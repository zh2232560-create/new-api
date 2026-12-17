package controller

import (
	"testing"

	"github.com/QuantumNous/new-api/service"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

// TestRetryParam429Fields verifies the new 429-specific retry fields.
func TestRetryParam429Fields(t *testing.T) {
	param := &service.RetryParam{
		RateLimitRetry: 0,
		UsedChannels:   make(map[int]struct{}),
	}

	// Test MarkChannelUsed
	param.MarkChannelUsed(1)
	param.MarkChannelUsed(2)
	param.MarkChannelUsed(1) // Duplicate
	assert.Equal(t, 2, param.GetUsedChannelCount())

	// Test IncreaseRateLimitRetry
	param.IncreaseRateLimitRetry()
	param.IncreaseRateLimitRetry()
	assert.Equal(t, 2, param.RateLimitRetry)
}

// TestShouldStopRateLimitRetry verifies the 429 retry stopping conditions.
func TestShouldStopRateLimitRetry(t *testing.T) {
	tests := []struct {
		name             string
		rateLimitRetry   int
		usedChannelCount int
		generalRetry     int
		totalChannels    int
		expectedStop     bool
	}{
		{
			name:             "Hard limit reached",
			rateLimitRetry:   100,
			usedChannelCount: 10,
			generalRetry:     5,
			totalChannels:    20,
			expectedStop:     true,
		},
		{
			name:             "All channels tried and general retries exhausted",
			rateLimitRetry:   20,
			usedChannelCount: 15,
			generalRetry:     10,
			totalChannels:    15,
			expectedStop:     true,
		},
		{
			name:             "Still have channels to try",
			rateLimitRetry:   20,
			usedChannelCount: 10,
			generalRetry:     10,
			totalChannels:    20,
			expectedStop:     false,
		},
		{
			name:             "General retries not exhausted",
			rateLimitRetry:   20,
			usedChannelCount: 15,
			generalRetry:     5,
			totalChannels:    15,
			expectedStop:     false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			param := &service.RetryParam{
				RateLimitRetry: tt.rateLimitRetry,
			}
			param.SetRetry(tt.generalRetry)
			for i := 0; i < tt.usedChannelCount; i++ {
				param.MarkChannelUsed(i)
			}

			result := shouldStopRateLimitRetry(param, tt.totalChannels)
			assert.Equal(t, tt.expectedStop, result)
		})
	}
}

// TestGetTotalAvailableChannels verifies the channel count estimation.
func TestGetTotalAvailableChannels(t *testing.T) {
	tests := []struct {
		name             string
		usedChannelCount int
		expectedMin      int
		expectedMax      int
	}{
		{
			name:             "No channels used yet",
			usedChannelCount: 0,
			expectedMin:      10,
			expectedMax:      10,
		},
		{
			name:             "5 channels used",
			usedChannelCount: 5,
			expectedMin:      15,
			expectedMax:      15,
		},
		{
			name:             "20 channels used",
			usedChannelCount: 20,
			expectedMin:      60,
			expectedMax:      60,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			param := &service.RetryParam{}
			for i := 0; i < tt.usedChannelCount; i++ {
				param.MarkChannelUsed(i)
			}

			result := getTotalAvailableChannels(nil, nil, param)
			require.GreaterOrEqual(t, result, tt.expectedMin)
			require.LessOrEqual(t, result, tt.expectedMax)
		})
	}
}

// Test429RetryDoesNotCountAsGeneralRetry simulates the key behavior:
// 429 errors should not increment the general retry counter.
func Test429RetryDoesNotCountAsGeneralRetry(t *testing.T) {
	param := &service.RetryParam{
		RateLimitRetry: 0,
		UsedChannels:   make(map[int]struct{}),
	}
	param.SetRetry(0)

	// Simulate hitting a 429 error
	param.IncreaseRateLimitRetry()
	param.MarkChannelUsed(1)
	param.ResetRetryNextTry() // This prevents the next IncreaseRetry() from incrementing

	// Next iteration of the loop
	initialRetry := param.GetRetry()
	param.IncreaseRetry() // Should not increment due to ResetRetryNextTry
	assert.Equal(t, initialRetry, param.GetRetry(), "429 error should not increment general retry counter")
	assert.Equal(t, 1, param.RateLimitRetry, "429 counter should be incremented")

	// Simulate a non-429 error
	param.IncreaseRetry() // Should increment normally
	assert.Equal(t, initialRetry+1, param.GetRetry(), "non-429 error should increment general retry counter")
}

// TestMaxRateLimitRetriesConstant verifies the constant is set correctly.
func TestMaxRateLimitRetriesConstant(t *testing.T) {
	assert.Equal(t, 100, maxRateLimitRetries)
}
