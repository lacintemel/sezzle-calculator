package api

import (
	"errors"

	"calculator/internal/calculator"
)

// Pointers distinguish an omitted or null operand from the number zero.
type request struct {
	Operation calculator.Operation `json:"operation"`
	A         *float64             `json:"a"`
	B         *float64             `json:"b"`
}

func (r request) validate() error {
	arity := r.Operation.Arity()
	switch {
	case r.Operation == "":
		return errors.New("Provide an operation.")
	case arity == 0:
		return calculator.ErrOperation
	case r.A == nil:
		return errors.New("Provide a number for a.")
	case arity == 2 && r.B == nil:
		return errors.New("Provide a number for b.")
	case arity == 1 && r.B != nil:
		return errors.New("This operation only takes a.")
	}
	return nil
}
