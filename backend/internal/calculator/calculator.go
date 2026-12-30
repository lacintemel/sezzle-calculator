// Package calculator evaluates real-valued operations using decimal arithmetic.
package calculator

import (
	"errors"
	"strings"

	"github.com/cockroachdb/apd/v3"
)

type Operation string

const (
	Add      Operation = "add"
	Subtract Operation = "subtract"
	Multiply Operation = "multiply"
	Divide   Operation = "divide"
	Power    Operation = "power"
	Sqrt     Operation = "sqrt"
	Percent  Operation = "percent"
)

var (
	ErrOperation = errors.New("Unknown operation.")
	ErrNumber    = errors.New("Enter a finite number within the supported range.")
	errRange     = errors.New("The result is outside the supported range.")
	rounded      = apd.Context{
		Precision: 50, Rounding: apd.RoundHalfEven,
		MaxExponent: 2000, MinExponent: -2000, Traps: apd.DefaultTraps,
	}
)

func (op Operation) Arity() int {
	switch op {
	case Sqrt, Percent:
		return 1
	case Add, Subtract, Multiply, Divide, Power:
		return 2
	default:
		return 0
	}
}

// Normalize before checking the limits so trailing zeros do not affect the budget.
func normalize(d *apd.Decimal) bool {
	if d == nil || d.Form != apd.Finite {
		return false
	}
	if d.IsZero() {
		d.SetInt64(0)
		return true
	}
	d.Reduce(d)
	digits := d.NumDigits()
	exponent := int64(d.Exponent) + digits - 1
	return digits <= 1024 && exponent >= -500 && exponent <= 500
}

func Parse(s string) (*apd.Decimal, error) {
	d, _, err := apd.NewFromString(s)
	if err != nil || !normalize(d) {
		return nil, ErrNumber
	}
	return d, nil
}

// Format keeps ordinary integers in fixed notation and avoids long runs of zeros.
func Format(d *apd.Decimal) string {
	exponent := int64(d.Exponent) + d.NumDigits() - 1
	if exponent >= -6 && exponent <= 20 {
		return d.Text('f')
	}
	return strings.ToLower(d.Text('E'))
}

func Calculate(op Operation, a, b *apd.Decimal) (*apd.Decimal, error) {
	if op.Arity() == 0 {
		return nil, ErrOperation
	}
	if a == nil || a.Form != apd.Finite || (op.Arity() == 2 && (b == nil || b.Form != apd.Finite)) {
		return nil, ErrNumber
	}
	var result apd.Decimal
	var err error
	switch op {
	case Add:
		_, err = apd.BaseContext.Add(&result, a, b)
	case Subtract:
		_, err = apd.BaseContext.Sub(&result, a, b)
	case Multiply:
		_, err = apd.BaseContext.Mul(&result, a, b)
	case Divide:
		if b.IsZero() {
			return nil, errors.New("Cannot divide by zero.")
		}
		_, err = rounded.Quo(&result, a, b)
	case Power:
		if b.IsZero() {
			return apd.New(1, 0), nil
		}
		if a.IsZero() && b.Negative {
			return nil, errors.New("Zero cannot have a negative exponent.")
		}
		if a.Negative && b.Exponent < 0 {
			return nil, errors.New("The result is not a real number.")
		}
		if new(apd.Decimal).Abs(b).Cmp(apd.New(10000, 0)) > 0 {
			return nil, errors.New("Exponent magnitude cannot exceed 10000.")
		}
		_, err = rounded.Pow(&result, a, b)
	case Sqrt:
		if a.Negative {
			return nil, errors.New("Cannot take the square root of a negative number.")
		}
		_, err = rounded.Sqrt(&result, a)
	case Percent:
		_, err = apd.BaseContext.Mul(&result, a, apd.New(1, -2))
	}
	if err != nil || !normalize(&result) {
		return nil, errRange
	}
	return &result, nil
}
