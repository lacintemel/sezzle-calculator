package calculator

import (
	"strings"
	"testing"
)

func TestExpressions(t *testing.T) {
	for expression, want := range map[string]string{
		"2 + 3 * 4": "14", "(2 + 3) * 4": "20", "10-2*3": "4", "8/2*2": "8",
		"10-3-2": "5", "2^3^2": "512", "-2^2": "-4", "(-2)^2": "4", "2^-3": "0.125",
		"2 * (3 + (4 - 1))": "12", "-2^-2": "-0.25", "1--2": "3",
		"0.1 * .2": "0.02", "1e-3 + 2E-3": "0.003", "sqrt(9+7)": "4",
		"200*percent(10)": "20", "0.1+0.2-0.3": "0", "(-2)^3": "-8",
	} {
		t.Run(expression, func(t *testing.T) {
			got, err := Evaluate(expression)
			if err != nil || Format(got) != want {
				t.Errorf("got %v, %v; want %s", got, err, want)
			}
		})
	}
}

func TestInvalidExpressions(t *testing.T) {
	for _, expression := range []string{"", " ", "(", "()", "(2+3", "2+3)", "2**3", "1..2", "1e", "2+", "2 3", "2(3)", "1/0", "2/(3-3)", "sqrt(-4)", "sqrt4", "(-1)^0.5", "0^-1", "1e99999", "alert(1)", "1;2", strings.Repeat("-", 129) + "1"} {
		t.Run(expression, func(t *testing.T) {
			if got, err := Evaluate(expression); err == nil {
				t.Errorf("accepted %q as %v", expression, got)
			}
		})
	}
}
