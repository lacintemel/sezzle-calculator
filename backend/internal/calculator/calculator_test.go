package calculator

import (
	"fmt"
	"testing"

	"github.com/cockroachdb/apd/v3"
)

func decimal(t *testing.T, s string) *apd.Decimal {
	t.Helper()
	d, err := Parse(s)
	if err != nil {
		t.Fatalf("Parse(%q): %v", s, err)
	}
	return d
}

func TestCalculate(t *testing.T) {
	tests := []struct {
		op         Operation
		a, b, want string
	}{
		{Add, "-1.25", "3", "1.75"},
		{Add, "0.1", "0.2", "0.3"},
		{Add, "-3", "-5", "-8"},
		{Add, "1e-300", "0", "1e-300"},
		{Add, "1e308", "-1e308", "0"},
		{Add, "5e-324", "5e-324", "1e-323"},
		{Subtract, "1", "4", "-3"},
		{Subtract, "-1.25", "-2.5", "1.25"},
		{Subtract, "0", "-3", "3"},
		{Subtract, "0.3", "0.1", "0.2"},
		{Subtract, "1e-300", "2e-300", "-1e-300"},
		{Subtract, "-1e307", "1e307", "-2e307"},
		{Multiply, "-2", "-3", "6"},
		{Multiply, "0", "1.7976931348623157e308", "0"},
		{Multiply, "-2.5", "4", "-10"},
		{Multiply, "1e-150", "1e-150", "1e-300"},
		{Multiply, "1e150", "1e150", "1e300"},
		{Multiply, "1e-300", "1e-50", "1e-350"},
		{Divide, "1", "4", "0.25"},
		{Divide, "0", "4", "0"},
		{Divide, "-1", "3", "-0.33333333333333333333333333333333333333333333333333"},
		{Divide, "-1.5", "-0.5", "3"},
		{Divide, "1e300", "1e150", "1e150"},
		{Divide, "1e-150", "1e150", "1e-300"},
		{Divide, "5e-324", "2", "2.5e-324"},
		{Power, "2", "-2", "0.25"},
		{Power, "0", "0", "1"},
		{Power, "0", "3", "0"},
		{Power, "-3", "0", "1"},
		{Power, "-3", "3", "-27"},
		{Power, "-2", "-4", "0.0625"},
		{Power, "2.25", "0.5", "1.5"},
		{Power, "10", "300", "1e300"},
		{Power, "10", "-300", "1e-300"},
		{Power, "10", "-400", "1e-400"},
		{Sqrt, "0", "0", "0"},
		{Sqrt, "2", "0", "1.4142135623730950488016887242096980785696718753769"},
		{Sqrt, "0.0625", "0", "0.25"},
		{Sqrt, "1e-300", "0", "1e-150"},
		{Sqrt, "1e300", "0", "1e150"},
		{Percent, "25", "0", "0.25"},
		{Percent, "-50", "0", "-0.5"},
		{Percent, "0", "0", "0"},
		{Percent, "-0.1", "0", "-0.001"},
		{Percent, "125.5", "0", "1.255"},
		{Percent, "1e-300", "0", "1e-302"},
		{Percent, "1e308", "0", "1e306"},
		{Percent, "5e-324", "0", "5e-326"},
		{Multiply, "0.1", "0.2", "0.02"},
		{Add, "9007199254740993.000001", "0.000002", "9007199254740993.000003"},
		{Divide, "2", "3", "0.66666666666666666666666666666666666666666666666667"},
		{Divide, "1.00000000000000000000000000000000000000000000000005", "1", "1"},
		{Power, "10", "400", "1e400"},
		{Multiply, "1e308", "2", "2e308"},
		{Add, "1e308", "1e308", "2e308"},
		{Subtract, "-1e308", "1e308", "-2e308"},
		{Divide, "1e308", "0.5", "2e308"},
	}
	for _, tc := range tests {
		t.Run(fmt.Sprintf("%s(%s,%s)", tc.op, tc.a, tc.b), func(t *testing.T) {
			got, err := Calculate(tc.op, decimal(t, tc.a), decimal(t, tc.b))
			if err != nil || got.Cmp(decimal(t, tc.want)) != 0 {
				t.Fatalf("got %v, %v; want %s", got, err, tc.want)
			}
		})
	}
}

func TestInvalidCalculation(t *testing.T) {
	tests := []struct {
		op   Operation
		a, b string
	}{
		{"round", "1", "1"},
		{Divide, "0", "0"},
		{Divide, "1", "0"},
		{Divide, "1", "-0"},
		{Sqrt, "-1", "0"},
		{Sqrt, "-5e-324", "0"},
		{Power, "-1", "0.5"},
		{Power, "0", "-1"},
		{Power, "10", "501"},
		{Power, "10", "-501"},
		{Power, "1", "10001"},
		{Multiply, "1e500", "10"},
		{Add, "9e500", "9e500"},
		{Subtract, "-9e500", "9e500"},
		{Divide, "9e500", "0.5"},
		{Percent, "1e-500", "0"},
	}
	for _, tc := range tests {
		t.Run(fmt.Sprintf("%s(%s,%s)", tc.op, tc.a, tc.b), func(t *testing.T) {
			if got, err := Calculate(tc.op, decimal(t, tc.a), decimal(t, tc.b)); err == nil {
				t.Fatalf("expected error, got %v", got)
			}
		})
	}
}

func TestInvalidNumbers(t *testing.T) {
	for _, s := range []string{"NaN", "Infinity", "-Inf", "", "1e-501", "1e501", "1..2", "bad"} {
		t.Run(s, func(t *testing.T) {
			if _, err := Parse(s); err == nil {
				t.Fatalf("accepted %q", s)
			}
		})
	}
	one := apd.New(1, 0)
	if _, err := Calculate(Add, &apd.Decimal{Form: apd.NaN}, one); err == nil {
		t.Error("accepted NaN")
	}
	if _, err := Calculate(Subtract, one, &apd.Decimal{Form: apd.Infinite}); err == nil {
		t.Error("accepted infinity")
	}
	if _, err := Calculate(Percent, &apd.Decimal{Form: apd.Infinite, Negative: true}, nil); err == nil {
		t.Error("accepted negative infinity")
	}
}
