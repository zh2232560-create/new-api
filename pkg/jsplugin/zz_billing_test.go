package jsplugin_test

import (
	"math"
	"os"
	"testing"
	"time"

	"github.com/QuantumNous/new-api/pkg/billingexpr"
	"github.com/QuantumNous/new-api/pkg/jsplugin"
	"github.com/QuantumNous/new-api/setting/billing_setting"
)

const taskExpr = `u("resolution") == "480p" ? tier("480p", u("duration") * 0.05) : u("resolution") == "768p" ? tier("768p", u("duration") * 0.06) : u("resolution") == "1088p" ? tier("1088p", u("duration") * 0.07) : u("resolution") == "1440p" ? tier("1440p", u("duration") * 0.08) : tier("default", u("duration") * 0.05)`

func TestZZBillingMinimax(t *testing.T) {
	source, err := os.ReadFile("../../plugins/tasks/minimax-h3/plugin.js")
	if err != nil {
		t.Fatal(err)
	}
	plugin, err := jsplugin.CompilePlugin(string(source), jsplugin.Options{Key: "minimax-h3", Version: "1.0.0", Timeout: 5 * time.Second})
	if err != nil {
		t.Fatal(err)
	}
	schema, _ := plugin.Meta.UsageForModel("minimax-h3-f-high")
	if err := billing_setting.SmokeTestTaskExpr(taskExpr, schema); err != nil {
		t.Fatalf("smoke test failed: %v", err)
	}
	cases := []struct {
		res  string
		sec  float64
		want float64
	}{
		{"480p", 3, 0.15},
		{"768p", 6, 0.36},
		{"1088p", 4, 0.28},
		{"1440p", 5, 0.40},
		{"unknown", 2, 0.10},
	}
	for _, c := range cases {
		got, trace, err := billingexpr.RunExprWithRequest(taskExpr, billingexpr.TokenParams{}, billingexpr.RequestInput{Usage: map[string]any{"duration": c.sec, "resolution": c.res}})
		if err != nil {
			t.Fatalf("%s err=%v", c.res, err)
		}
		if math.Abs(got-c.want) > 1e-9 {
			t.Fatalf("%s got=%v want=%v tier=%s", c.res, got, c.want, trace.MatchedTier)
		}
		t.Logf("%s %vs => $%v tier=%s", c.res, c.sec, got, trace.MatchedTier)
	}
}
