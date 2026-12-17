package model

import (
	"testing"
	"time"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/constant"
	"github.com/QuantumNous/new-api/setting/operation_setting"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func resetModelCooldownState() {
	modelCooldownLock.Lock()
	modelCooldownMap = make(map[modelCooldownKey]time.Time)
	modelCooldownLock.Unlock()
}

func cooldownChannel(id int, key string) *Channel {
	return &Channel{Id: id, Key: key}
}

func TestCoolingDownChannels(t *testing.T) {
	previous := *operation_setting.GetModelCooldownSetting()
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previous
		resetModelCooldownState()
	})
	setting := operation_setting.GetModelCooldownSetting()
	base := time.Unix(1_700_000_000, 0)
	channels := []*Channel{
		cooldownChannel(1, "k1"),
		cooldownChannel(2, "k1"),
		cooldownChannel(3, "k2"),
	}

	tests := []struct {
		name        string
		enabled     bool
		seconds     int
		markModel   string
		filterModel string
		now         time.Time
		want        []int
	}{
		{
			name:        "disabled keeps every channel",
			enabled:     false,
			seconds:     60,
			markModel:   "m",
			filterModel: "m",
			now:         base.Add(time.Second),
			want:        []int{1, 2, 3},
		},
		{
			name:        "cooled account drops every channel sharing its key",
			enabled:     true,
			seconds:     60,
			markModel:   "m",
			filterModel: "m",
			now:         base.Add(time.Second),
			want:        []int{3},
		},
		{
			name:        "other models stay selectable",
			enabled:     true,
			seconds:     60,
			markModel:   "m",
			filterModel: "n",
			now:         base.Add(time.Second),
			want:        []int{1, 2, 3},
		},
		{
			name:        "expired cooldown restores the account",
			enabled:     true,
			seconds:     60,
			markModel:   "m",
			filterModel: "m",
			now:         base.Add(61 * time.Second),
			want:        []int{1, 2, 3},
		},
	}

	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			resetModelCooldownState()
			setting.Enabled = tc.enabled
			setting.Seconds = tc.seconds
			MarkModelCooldown(1, "k1", tc.markModel, base)

			got := coolingDownChannels(channels, tc.filterModel, tc.now)
			ids := make([]int, 0, len(got))
			for _, channel := range got {
				ids = append(ids, channel.Id)
			}
			assert.Equal(t, tc.want, ids)
		})
	}
}

func TestChannelCoolingDownMultiKey(t *testing.T) {
	previous := *operation_setting.GetModelCooldownSetting()
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previous
		resetModelCooldownState()
	})
	setting := operation_setting.GetModelCooldownSetting()
	setting.Enabled = true
	setting.Seconds = 60
	now := time.Unix(1_700_000_000, 0)

	channel := &Channel{Id: 5, Key: "k1\nk2"}
	channel.ChannelInfo.IsMultiKey = true

	MarkModelCooldown(5, "k1", "m", now)
	assert.False(t, channelCoolingDown(channel, "m", now.Add(time.Second)))

	MarkModelCooldown(5, "k2", "m", now)
	assert.True(t, channelCoolingDown(channel, "m", now.Add(time.Second)))
}

func TestMarkModelCooldownIgnoresEmptyModelAndDisabled(t *testing.T) {
	previous := *operation_setting.GetModelCooldownSetting()
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previous
		resetModelCooldownState()
	})
	setting := operation_setting.GetModelCooldownSetting()
	now := time.Unix(1_700_000_000, 0)

	setting.Enabled = true
	setting.Seconds = 60
	MarkModelCooldown(7, "k", "", now)
	assert.Empty(t, modelCooldownMap)

	setting.Enabled = false
	MarkModelCooldown(7, "k", "m", now)
	assert.Empty(t, modelCooldownMap)

	setting.Enabled = true
	setting.Seconds = 0
	MarkModelCooldown(7, "k", "m", now)
	assert.Empty(t, modelCooldownMap)
}

func TestMarkModelCooldownPrunesExpiredEntry(t *testing.T) {
	previous := *operation_setting.GetModelCooldownSetting()
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previous
		resetModelCooldownState()
	})
	setting := operation_setting.GetModelCooldownSetting()
	setting.Enabled = true
	setting.Seconds = 60
	base := time.Unix(1_700_000_000, 0)

	MarkModelCooldown(1, "k1", "m", base)
	require.Len(t, modelCooldownMap, 1)

	got := coolingDownChannels([]*Channel{cooldownChannel(1, "k1")}, "m", base.Add(61*time.Second))
	assert.Len(t, got, 1)
	assert.Empty(t, modelCooldownMap)
}

func TestModelCooldownSkipsSharedAccountInSelection(t *testing.T) {
	truncateTables(t)
	previousSetting := *operation_setting.GetModelCooldownSetting()
	previousMemoryCache := common.MemoryCacheEnabled
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previousSetting
		common.MemoryCacheEnabled = previousMemoryCache
		resetModelCooldownState()
		InitChannelCache()
	})
	resetModelCooldownState()
	setting := operation_setting.GetModelCooldownSetting()
	setting.Enabled = true
	setting.Seconds = 60

	highPriority := int64(10)
	lowPriority := int64(1)
	weight := uint(1)
	high := Channel{Id: 920001, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "high", Models: "m", Group: "default", Key: "shared-key", Priority: &highPriority, Weight: &weight}
	low := Channel{Id: 920002, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "low", Models: "m", Group: "default", Key: "shared-key", Priority: &lowPriority, Weight: &weight}
	other := Channel{Id: 920003, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "other", Models: "m", Group: "default", Key: "other-key", Priority: &lowPriority, Weight: &weight}
	require.NoError(t, high.Insert())
	require.NoError(t, low.Insert())
	require.NoError(t, other.Insert())

	common.MemoryCacheEnabled = true
	InitChannelCache()

	selected, _, err := GetRandomSatisfiedChannel("default", "m", 0, nil)
	require.NoError(t, err)
	require.NotNil(t, selected)
	assert.Equal(t, high.Id, selected.Id)

	// The 429 cools the shared upstream account, so both high and low are
	// skipped even though only high was tried.
	MarkModelCooldown(high.Id, high.Key, "m", time.Now())

	selected, _, err = GetRandomSatisfiedChannel("default", "m", 0, nil)
	require.NoError(t, err)
	require.NotNil(t, selected)
	assert.Equal(t, other.Id, selected.Id)

	// Cooling the remaining account must not turn into "no available channel":
	// the request falls back to the requested tier.
	MarkModelCooldown(other.Id, other.Key, "m", time.Now())

	selected, _, err = GetRandomSatisfiedChannel("default", "m", 0, nil)
	require.NoError(t, err)
	require.NotNil(t, selected)
	assert.Equal(t, high.Id, selected.Id)

	resetModelCooldownState()
	MarkModelCooldown(high.Id, high.Key, "m", time.Now())

	common.MemoryCacheEnabled = false
	selected, _, err = GetChannel("default", "m", 0, nil)
	require.NoError(t, err)
	require.NotNil(t, selected)
	assert.Equal(t, other.Id, selected.Id)
}

func TestModelCooldownKeepsRetryTierMapping(t *testing.T) {
	truncateTables(t)
	previousSetting := *operation_setting.GetModelCooldownSetting()
	previousMemoryCache := common.MemoryCacheEnabled
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previousSetting
		common.MemoryCacheEnabled = previousMemoryCache
		resetModelCooldownState()
		InitChannelCache()
	})
	resetModelCooldownState()
	setting := operation_setting.GetModelCooldownSetting()
	setting.Enabled = true
	setting.Seconds = 60

	weight := uint(1)
	top := int64(10)
	middle := int64(8)
	bottom := int64(1)
	channels := []Channel{
		{Id: 930001, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "top-a", Models: "m", Group: "default", Key: "key-a", Priority: &top, Weight: &weight},
		{Id: 930002, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "top-b", Models: "m", Group: "default", Key: "key-b", Priority: &top, Weight: &weight},
		{Id: 930003, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "middle", Models: "m", Group: "default", Key: "key-c", Priority: &middle, Weight: &weight},
		{Id: 930004, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "bottom", Models: "m", Group: "default", Key: "key-d", Priority: &bottom, Weight: &weight},
	}
	for i := range channels {
		require.NoError(t, channels[i].Insert())
	}

	common.MemoryCacheEnabled = true
	InitChannelCache()

	// Retry 1 means "second priority tier". Cooling the whole top tier must not
	// collapse it onto the bottom tier.
	MarkModelCooldown(930001, "key-a", "m", time.Now())
	MarkModelCooldown(930002, "key-b", "m", time.Now())

	selected, _, err := GetRandomSatisfiedChannel("default", "m", 1, nil)
	require.NoError(t, err)
	require.NotNil(t, selected)
	assert.Equal(t, 930003, selected.Id)
}

func resetAccountQueuesForTest() {
	accountQueueLock.Lock()
	accountQueues = make(map[accountQueueKey]*accountQueue)
	accountQueueLock.Unlock()
}

func TestNextAccountSlotRoundRobin(t *testing.T) {
	truncateTables(t)
	previousSetting := *operation_setting.GetModelCooldownSetting()
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previousSetting
		resetModelCooldownState()
		resetAccountQueuesForTest()
	})
	setting := operation_setting.GetModelCooldownSetting()
	setting.Enabled = false
	resetAccountQueuesForTest()

	// Two single-key channels plus one three-key channel in the same tier:
	// every account must be served once before any repeats.
	p := int64(5)
	weight := uint(1)
	channels := []*Channel{
		{Id: 940001, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "a", Models: "m", Group: "default", Key: "key-a", Priority: &p, Weight: &weight},
		{Id: 940002, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "b", Models: "m", Group: "default", Key: "key-b", Priority: &p, Weight: &weight},
		{Id: 940003, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "multi", Models: "m", Group: "default", Key: "key-c\nkey-d\nkey-e", Priority: &p, Weight: &weight},
	}
	channels[2].ChannelInfo.IsMultiKey = true
	channelsIDM = map[int]*Channel{}
	for _, ch := range channels {
		channelsIDM[ch.Id] = ch
	}
	defer func() {
		channelsIDM = nil
	}()

	now := time.Unix(1_700_000_000, 0)
	var got []string
	for range 10 {
		slot, ok := nextAccountSlot("default", "m", 5, channels, now)
		require.True(t, ok)
		got = append(got, slot.account)
	}
	// One full rotation covers all five accounts exactly once.
	first := got[:5]
	assert.ElementsMatch(t, []string{"key-a", "key-b", "key-c", "key-d", "key-e"}, first)
	// The second pass repeats the same rotation instead of re-rolling randomly.
	second := got[5:]
	assert.ElementsMatch(t, []string{"key-a", "key-b", "key-c", "key-d", "key-e"}, second)
}

func TestNextAccountSlotSkipsCoolingAccount(t *testing.T) {
	truncateTables(t)
	previousSetting := *operation_setting.GetModelCooldownSetting()
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previousSetting
		resetModelCooldownState()
		resetAccountQueuesForTest()
	})
	setting := operation_setting.GetModelCooldownSetting()
	setting.Enabled = true
	setting.Seconds = 60
	resetAccountQueuesForTest()

	p := int64(5)
	weight := uint(1)
	channels := []*Channel{
		{Id: 940011, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "a", Models: "m", Group: "default", Key: "key-a", Priority: &p, Weight: &weight},
		{Id: 940012, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "b", Models: "m", Group: "default", Key: "key-b", Priority: &p, Weight: &weight},
	}
	channelsIDM = map[int]*Channel{}
	for _, ch := range channels {
		channelsIDM[ch.Id] = ch
	}
	defer func() {
		channelsIDM = nil
	}()

	now := time.Unix(1_700_000_000, 0)
	MarkModelCooldown(940011, "key-a", "m", now)

	slot, ok := nextAccountSlot("default", "m", 5, channels, now.Add(time.Second))
	require.True(t, ok)
	assert.Equal(t, "key-b", slot.account)
}

func TestAccountQueueRebuildsOnMembershipChange(t *testing.T) {
	truncateTables(t)
	t.Cleanup(func() {
		resetAccountQueuesForTest()
	})
	resetAccountQueuesForTest()

	p := int64(5)
	weight := uint(1)
	base := []*Channel{
		{Id: 950001, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "a", Models: "m", Group: "default", Key: "key-a", Priority: &p, Weight: &weight},
		{Id: 950002, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "b", Models: "m", Group: "default", Key: "key-b", Priority: &p, Weight: &weight},
	}
	channelsIDM = map[int]*Channel{}
	for _, ch := range base {
		channelsIDM[ch.Id] = ch
	}
	now := time.Unix(1_700_000_000, 0)

	slot, _ := nextAccountSlot("default", "m", 5, base, now)
	require.Equal(t, "key-a", slot.account)

	// Adding a channel must rebuild the rotation instead of using the stale one.
	extended := append(append([]*Channel{}, base...), &Channel{Id: 950003, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "c", Models: "m", Group: "default", Key: "key-c", Priority: &p, Weight: &weight})
	channelsIDM[950003] = extended[2]

	seen := map[string]bool{}
	for range 4 {
		slot, ok := nextAccountSlot("default", "m", 5, extended, now)
		require.True(t, ok)
		seen[slot.account] = true
	}
	assert.Contains(t, seen, "key-c")

	channelsIDM = nil
}

func TestAccountQueueRotationPersistsAcrossCacheSync(t *testing.T) {
	truncateTables(t)
	previousSetting := *operation_setting.GetModelCooldownSetting()
	previousMemoryCache := common.MemoryCacheEnabled
	t.Cleanup(func() {
		*operation_setting.GetModelCooldownSetting() = previousSetting
		common.MemoryCacheEnabled = previousMemoryCache
		resetModelCooldownState()
		resetAccountQueuesForTest()
		InitChannelCache()
	})
	setting := operation_setting.GetModelCooldownSetting()
	setting.Enabled = false
	resetAccountQueuesForTest()

	p := int64(5)
	weight := uint(1)
	a := Channel{Id: 960001, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "a", Models: "m", Group: "default", Key: "key-a", Priority: &p, Weight: &weight}
	b := Channel{Id: 960002, Type: constant.ChannelTypeOpenAI, Status: common.ChannelStatusEnabled, Name: "b", Models: "m", Group: "default", Key: "key-b", Priority: &p, Weight: &weight}
	require.NoError(t, a.Insert())
	require.NoError(t, b.Insert())

	common.MemoryCacheEnabled = true
	InitChannelCache()

	first, firstKey, err := GetRandomSatisfiedChannel("default", "m", 0, nil)
	require.NoError(t, err)
	require.NotNil(t, first)
	assert.Equal(t, a.Id, first.Id)
	assert.Equal(t, "key-a", firstKey)

	// A periodic cache sync must not restart the rotation: with sparse traffic
	// every sync would otherwise send the next request to the same head again.
	InitChannelCache()

	second, secondKey, err := GetRandomSatisfiedChannel("default", "m", 0, nil)
	require.NoError(t, err)
	require.NotNil(t, second)
	assert.Equal(t, b.Id, second.Id)
	assert.Equal(t, "key-b", secondKey)

	// Editing a channel's keys must rebuild the rotation and serve the new key
	// instead of a stale one.
	b.Key = "key-b2"
	require.NoError(t, b.Update())
	InitChannelCache()

	_, thirdKey, err := GetRandomSatisfiedChannel("default", "m", 0, nil)
	require.NoError(t, err)
	assert.Equal(t, "key-a", thirdKey)

	_, fourthKey, err := GetRandomSatisfiedChannel("default", "m", 0, nil)
	require.NoError(t, err)
	assert.Equal(t, "key-b2", fourthKey)
}
