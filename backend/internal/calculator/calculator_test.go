package calculator

import (
	"math"
	"testing"
)

func TestCalculate(t *testing.T) {
	tests := []struct {
		op         Operation
		a, b, want float64
	}{
		{Add, -1.25, 3, 1.75},
		{Subtract, 1, 4, -3},
		{Multiply, -2, -3, 6},
		{Divide, 1, 4, 0.25},
		{Power, 2, -2, 0.25},
		{Power, 0, 0, 1},
		{Power, -3, 3, -27},
		{Sqrt, 0, 0, 0},
		{Sqrt, 2, 0, math.Sqrt2},
		{Percent, 25, 0, 0.25},
		{Percent, -50, 0, -0.5},
	}
	for _, tc := range tests {
		t.Run(string(tc.op), func(t *testing.T) {
			got, err := Calculate(tc.op, tc.a, tc.b)
			if err != nil || got != tc.want {
				t.Errorf("Calculate(%q, %v, %v) = %v, %v; want %v", tc.op, tc.a, tc.b, got, err, tc.want)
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
		{Divide, 1, math.Copysign(0, -1)},
		{Sqrt, -1, 0},
		{Power, -1, 0.5},
		{Power, 0, -1},
		{Power, 10, 400},
		{Multiply, math.MaxFloat64, 2},
		{Add, math.NaN(), 2},
		{Subtract, 1, math.Inf(1)},
	}
	for _, tc := range tests {
		if _, err := Calculate(tc.op, tc.a, tc.b); err == nil {
			t.Errorf("expected error for %q(%v, %v)", tc.op, tc.a, tc.b)
		}
	}
}
