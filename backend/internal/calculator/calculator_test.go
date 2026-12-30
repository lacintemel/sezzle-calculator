package calculator

import (
	"fmt"
	"math"
	"testing"
)

func TestCalculate(t *testing.T) {
	tests := []struct {
		op         Operation
		a, b, want float64
	}{
		{Add, -1.25, 3, 1.75},
		{Add, 0.1, 0.2, 0.3},
		{Add, -3, -5, -8},
		{Add, 1e-300, 0, 1e-300},
		{Add, 1e308, -1e308, 0},
		{Add, math.SmallestNonzeroFloat64, math.SmallestNonzeroFloat64, 2 * math.SmallestNonzeroFloat64},
		{Subtract, 1, 4, -3},
		{Subtract, -1.25, -2.5, 1.25},
		{Subtract, 0, -3, 3},
		{Subtract, 0.3, 0.1, 0.2},
		{Subtract, 1e-300, 2e-300, -1e-300},
		{Subtract, -1e307, 1e307, -2e307},
		{Multiply, -2, -3, 6},
		{Multiply, 0, math.MaxFloat64, 0},
		{Multiply, -2.5, 4, -10},
		{Multiply, 1e-150, 1e-150, 1e-300},
		{Multiply, 1e150, 1e150, 1e300},
		{Multiply, 1e-300, 1e-50, 0},
		{Divide, 1, 4, 0.25},
		{Divide, 0, 4, 0},
		{Divide, -1, 3, -0.3333333333333333},
		{Divide, -1.5, -0.5, 3},
		{Divide, 1e300, 1e150, 1e150},
		{Divide, 1e-150, 1e150, 1e-300},
		{Divide, math.SmallestNonzeroFloat64, 2, 0},
		{Power, 2, -2, 0.25},
		{Power, 0, 0, 1},
		{Power, 0, 3, 0},
		{Power, -3, 0, 1},
		{Power, -3, 3, -27},
		{Power, -2, -4, 0.0625},
		{Power, 2.25, 0.5, 1.5},
		{Power, 10, 300, 1e300},
		{Power, 10, -300, 1e-300},
		{Power, 10, -400, 0},
		{Sqrt, 0, 0, 0},
		{Sqrt, 2, 0, math.Sqrt2},
		{Sqrt, 0.0625, 0, 0.25},
		{Sqrt, 1e-300, 0, 1e-150},
		{Sqrt, 1e300, 0, 1e150},
		{Percent, 25, 0, 0.25},
		{Percent, -50, 0, -0.5},
		{Percent, 0, 0, 0},
		{Percent, -0.1, 0, -0.001},
		{Percent, 125.5, 0, 1.255},
		{Percent, 1e-300, 0, 1e-302},
		{Percent, 1e308, 0, 1e306},
		{Percent, math.SmallestNonzeroFloat64, 0, 0},
	}
	for _, tc := range tests {
		t.Run(fmt.Sprintf("%s(%g,%g)", tc.op, tc.a, tc.b), func(t *testing.T) {
			got, err := Calculate(tc.op, tc.a, tc.b)
			// Relative tolerance keeps tiny results distinct from zero.
			tolerance := math.Abs(tc.want) * 1e-14
			if err != nil || math.IsNaN(got) || math.Abs(got-tc.want) > tolerance {
				t.Errorf("got %g, %v; want %g", got, err, tc.want)
			}
		})
	}
}

func TestInvalidCalculation(t *testing.T) {
	tests := []struct {
		op   Operation
		a, b float64
	}{
		{"round", 1, 1},
		{Divide, 0, 0},
		{Divide, 1, 0},
		{Divide, 1, math.Copysign(0, -1)},
		{Sqrt, -1, 0},
		{Sqrt, -math.SmallestNonzeroFloat64, 0},
		{Power, -1, 0.5},
		{Power, 0, -1},
		{Power, 10, 400},
		{Multiply, math.MaxFloat64, 2},
		{Add, math.MaxFloat64, math.MaxFloat64},
		{Subtract, -math.MaxFloat64, math.MaxFloat64},
		{Divide, math.MaxFloat64, 0.5},
		{Add, math.NaN(), 2},
		{Subtract, 1, math.Inf(1)},
		{Percent, math.Inf(-1), 0},
	}
	for _, tc := range tests {
		t.Run(fmt.Sprintf("%s(%g,%g)", tc.op, tc.a, tc.b), func(t *testing.T) {
			if got, err := Calculate(tc.op, tc.a, tc.b); err == nil {
				t.Errorf("got %g, want error", got)
			}
		})
	}
}
