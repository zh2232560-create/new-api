package model

import (
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/setting/operation_setting"
)

// maxModelCooldownSeconds bounds the configured cooldown so a mistyped value
// can never park an account for an excessive amount of time.
const maxModelCooldownSeconds = 3600

// modelCooldownKey identifies an upstream rate-limit bucket. Limits are
// enforced per upstream account (API key), not per channel, so channels that
// share a key must share the cooldown too.
type modelCooldownKey struct {
	accountKey string
	model      string
}

var (
	modelCooldownLock sync.Mutex
	modelCooldownMap  = make(map[modelCooldownKey]time.Time)
)

// modelCooldownDuration returns the configured cooldown length and whether the
// feature is active. A disabled setting or a non-positive duration turns the
// feature off.
func modelCooldownDuration() (time.Duration, bool) {
	setting := operation_setting.GetModelCooldownSetting()
	if !setting.Enabled || setting.Seconds <= 0 {
		return 0, false
	}
	seconds := min(setting.Seconds, maxModelCooldownSeconds)
	return time.Duration(seconds) * time.Second, true
}

// accountCooldownID derives the cooldown identity of an account. Channels
// without a usable key fall back to their channel id so marking and filtering
// still agree.
func accountCooldownID(channelID int, key string) string {
	if key = strings.TrimSpace(key); key != "" {
		return key
	}
	return "channel:" + strconv.Itoa(channelID)
}

// accountCooldownKeys lists the upstream accounts a channel can currently use.
func accountCooldownKeys(channel *Channel) []string {
	if !channel.ChannelInfo.IsMultiKey {
		return []string{accountCooldownID(channel.Id, channel.Key)}
	}
	keys := channel.GetKeys()
	statusList := channel.ChannelInfo.MultiKeyStatusList
	accounts := make([]string, 0, len(keys))
	for i, key := range keys {
		if statusList != nil {
			if status, ok := statusList[i]; ok && status != common.ChannelStatusEnabled {
				continue
			}
		}
		if strings.TrimSpace(key) == "" {
			continue
		}
		accounts = append(accounts, accountCooldownID(channel.Id, key))
	}
	if len(accounts) == 0 {
		// Every key is disabled: keep the channel selectable so the normal
		// "no available key" handling can report the real problem.
		return nil
	}
	return accounts
}

// MarkModelCooldown records that the account behind channelID received an
// upstream 429 for model, so selection avoids that account until it expires.
func MarkModelCooldown(channelID int, usingKey string, model string, now time.Time) {
	if model == "" {
		return
	}
	duration, enabled := modelCooldownDuration()
	if !enabled {
		return
	}
	modelCooldownLock.Lock()
	modelCooldownMap[modelCooldownKey{accountKey: accountCooldownID(channelID, usingKey), model: model}] = now.Add(duration)
	modelCooldownLock.Unlock()
}

// channelCoolingDown reports whether every account the channel can use is
// cooling down for model.
func channelCoolingDown(channel *Channel, model string, now time.Time) bool {
	if channel == nil || model == "" {
		return false
	}
	accounts := accountCooldownKeys(channel)
	if len(accounts) == 0 {
		return false
	}
	if _, enabled := modelCooldownDuration(); !enabled {
		return false
	}
	modelCooldownLock.Lock()
	defer modelCooldownLock.Unlock()
	for _, account := range accounts {
		key := modelCooldownKey{accountKey: account, model: model}
		expireAt, ok := modelCooldownMap[key]
		if !ok {
			return false
		}
		if !now.Before(expireAt) {
			delete(modelCooldownMap, key)
			return false
		}
	}
	return true
}

// coolingDownChannels drops the channels whose usable accounts are all
// cooling down for model. It returns the input slice unchanged when nothing is
// dropped so callers keep the original candidate ordering.
func coolingDownChannels(channels []*Channel, model string, now time.Time) []*Channel {
	if len(channels) == 0 || model == "" {
		return channels
	}
	if _, enabled := modelCooldownDuration(); !enabled {
		return channels
	}
	kept := make([]*Channel, 0, len(channels))
	for _, channel := range channels {
		if channelCoolingDown(channel, model, now) {
			continue
		}
		kept = append(kept, channel)
	}
	if len(kept) == len(channels) {
		return channels
	}
	return kept
}
