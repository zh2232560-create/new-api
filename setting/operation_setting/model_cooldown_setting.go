package operation_setting

import "github.com/QuantumNous/new-api/setting/config"

// ModelCooldownSetting controls the temporary per-(channel, model) cooldown
// applied after an upstream HTTP 429. While a (channel, model) pair is cooling
// down, channel selection skips it so retries and following requests do not
// immediately hit the throttled pair again. The pair becomes selectable again
// automatically once the cooldown expires.
type ModelCooldownSetting struct {
	Enabled bool `json:"enabled"`
	Seconds int  `json:"seconds"`
}

var modelCooldownSetting = ModelCooldownSetting{
	Enabled: false,
	Seconds: 60,
}

func init() {
	config.GlobalConfig.Register("model_cooldown_setting", &modelCooldownSetting)
}

func GetModelCooldownSetting() *ModelCooldownSetting {
	return &modelCooldownSetting
}
