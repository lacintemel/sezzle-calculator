package api

import (
	"errors"

	"calculator/internal/calculator"
	"github.com/cockroachdb/apd/v3"
)

type operand struct{ value *apd.Decimal }

// Read the original JSON numeric token without first converting it to binary.
func (o *operand) UnmarshalJSON(data []byte) error {
	value, err := calculator.Parse(string(data))
	o.value = value
	return err
}

type request struct {
	Expression *string              `json:"expression"`
	Operation  calculator.Operation `json:"operation"`
	A          *operand             `json:"a"`
	B          *operand             `json:"b"`
}

func (r request) validate() error {
	if r.Expression != nil {
		if r.Operation != "" || r.A != nil || r.B != nil {
			return errors.New("Provide either an expression or an operation.")
		}
		return nil
	}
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

func (r request) evaluate() (*apd.Decimal, error) {
	if r.Expression != nil {
		return calculator.Evaluate(*r.Expression)
	}
	var b *apd.Decimal
	if r.B != nil {
		b = r.B.value
	}
	return calculator.Calculate(r.Operation, r.A.value, b)
}
