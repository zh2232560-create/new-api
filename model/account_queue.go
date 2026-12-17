package model

import (
	"hash/fnv"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
)

// Per-(group, model, priority) round-robin queue of upstream accounts (API
// keys). Rotating the head yields an equal number of requests to every account
// inside the same tier, regardless of how many channels those accounts are
// spread over. Cooldowns are honored per account: a cooling account is skipped
// and only re-enters the rotation once it becomes available again.

type accountQueueKey struct {
	group    string
	model    string
	priority int64
}

// accountQueueSlot is one account inside a tier's rotation.
type accountQueueSlot struct {
	channelID int
	account   string // cooldown identity (raw key, or "channel:<id>" for keyless channels)
	rawKey    string // actual upstream key; empty for keyless channels
}

// accountQueue is the rotation for one (group, model, priority).
type accountQueue struct {
	signature string // fingerprint of the tier this queue was built from
	slots     []accountQueueSlot
	head      int
}

var (
	accountQueueLock sync.Mutex
	accountQueues    = make(map[accountQueueKey]*accountQueue)
)

// ResetAccountQueues drops every per-tier rotation. Selection rebuilds queues
// lazily whenever their tier fingerprint changes, so this is only needed by
// tests to start from a clean rotation state.
func ResetAccountQueues() {
	accountQueueLock.Lock()
	accountQueues = make(map[accountQueueKey]*accountQueue)
	accountQueueLock.Unlock()
}

// buildAccountQueue expands the tier's channels into one slot per usable
// upstream account, deduplicated and deterministically ordered. Channels that
// share an upstream key produce a single slot so the shared account is not
// weighted more heavily than a dedicated one.
func buildAccountQueue(channels []*Channel) []accountQueueSlot {
	seen := make(map[string]struct{})
	var slots []accountQueueSlot
	for _, channel := range channels {
		if channel == nil {
			continue
		}
		for _, account := range accountCooldownKeys(channel) {
			if _, ok := seen[account]; ok {
				continue
			}
			seen[account] = struct{}{}
			rawKey := account
			if strings.HasPrefix(account, "channel:") {
				rawKey = ""
			}
			slots = append(slots, accountQueueSlot{channelID: channel.Id, account: account, rawKey: rawKey})
		}
	}
	sort.Slice(slots, func(i, j int) bool {
		if slots[i].channelID != slots[j].channelID {
			return slots[i].channelID < slots[j].channelID
		}
		return slots[i].account < slots[j].account
	})
	return slots
}

// tierSignature returns a fingerprint of the tier's membership, priorities and
// usable accounts. The rotation is rebuilt lazily whenever this changes, so
// channel edits are picked up without wiping in-flight rotation state on
// periodic cache syncs.
func tierSignature(channels []*Channel) string {
	type chanSig struct {
		id       int
		priority int64
		keysHash uint64
	}
	sigs := make([]chanSig, 0, len(channels))
	for _, channel := range channels {
		if channel == nil {
			continue
		}
		hasher := fnv.New64a()
		for _, account := range accountCooldownKeys(channel) {
			hasher.Write([]byte(account))
			hasher.Write([]byte{0})
		}
		sigs = append(sigs, chanSig{id: channel.Id, priority: channel.GetPriority(), keysHash: hasher.Sum64()})
	}
	sort.Slice(sigs, func(i, j int) bool { return sigs[i].id < sigs[j].id })
	var sb strings.Builder
	for _, sig := range sigs {
		sb.WriteString(strconv.Itoa(sig.id))
		sb.WriteByte(':')
		sb.WriteString(strconv.FormatInt(sig.priority, 10))
		sb.WriteByte(':')
		sb.WriteString(strconv.FormatUint(sig.keysHash, 16))
		sb.WriteByte(';')
	}
	return sb.String()
}

func accountQueueNeedsRebuild(q *accountQueue, channels []*Channel) bool {
	if q == nil {
		return true
	}
	return q.signature != tierSignature(channels)
}

// nextAccountSlot picks the next non-cooling account in the tier's rotation,
// advancing the head. When every account is cooling it returns the current head
// anyway so the request can still be attempted (and re-marked on failure). The
// second return reports whether the returned slot is not cooling.
func nextAccountSlot(group, model string, priority int64, channels []*Channel, now time.Time) (accountQueueSlot, bool) {
	accountQueueLock.Lock()
	defer accountQueueLock.Unlock()

	key := accountQueueKey{group: group, model: model, priority: priority}
	q := accountQueues[key]
	if accountQueueNeedsRebuild(q, channels) {
		q = &accountQueue{signature: tierSignature(channels), slots: buildAccountQueue(channels)}
		accountQueues[key] = q
	}
	n := len(q.slots)
	if n == 0 {
		return accountQueueSlot{}, false
	}
	for i := 0; i < n; i++ {
		idx := (q.head + i) % n
		slot := q.slots[idx]
		ch, ok := channelsIDM[slot.channelID]
		if !ok || ch == nil {
			continue
		}
		if !channelCoolingDown(ch, model, now) {
			q.head = (idx + 1) % n
			return slot, true
		}
	}
	// Every account in the tier is cooling: fall back to rotating the head.
	q.head = (q.head + 1) % n
	return q.slots[q.head], false
}
