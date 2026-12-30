// Package calculator evaluates real-valued operations.
package calculator

import (
	"errors"
	"math"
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
	ErrNumber    = errors.New("Enter a finite number.")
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

func finite(n float64) bool {
	return !math.IsInf(n, 0) && !math.IsNaN(n)
}

func Calculate(op Operation, a, b float64) (float64, error) {
	if !finite(a) || !finite(b) {
		return 0, ErrNumber
	}
	var result float64
	switch op {
	case Add:
		result = a + b
	case Subtract:
		result = a - b
	case Multiply:
		result = a * b
	case Divide:
		if b == 0 {
			return 0, errors.New("Cannot divide by zero.")
		}
		result = a / b
	case Power:
		if a == 0 && b < 0 {
			return 0, errors.New("Zero cannot have a negative exponent.")
		}
		result = math.Pow(a, b)
	case Sqrt:
		if a < 0 {
			return 0, errors.New("Cannot take the square root of a negative number.")
		}
		result = math.Sqrt(a)
	case Percent:
		result = a / 100
	default:
		return 0, ErrOperation
	}
	if math.IsNaN(result) {
		return 0, errors.New("The result is not a real number.")
	}
	if math.IsInf(result, 0) {
		return 0, errors.New("The result is too large.")
	}
	return result, nil
}
