package calculator

import (
	"errors"
	"regexp"
	"strings"

	"github.com/cockroachdb/apd/v3"
)

var (
	ErrSyntax = errors.New("Check the numbers, operators and parentheses.")
	number    = regexp.MustCompile(`^([0-9]+(\.[0-9]*)?|\.[0-9]+)([eE][+-]?[0-9]+)?`)
)

type parser struct {
	rest  string
	terms int
}

func Evaluate(expression string) (*apd.Decimal, error) {
	p := parser{rest: strings.TrimSpace(expression)}
	result, err := p.expression(0)
	if err != nil {
		return nil, err
	}
	if p.rest != "" {
		return nil, ErrSyntax
	}
	return result, nil
}

func (p *parser) take(token string) bool {
	if !strings.HasPrefix(p.rest, token) {
		return false
	}
	p.rest = strings.TrimLeft(p.rest[len(token):], " \n\r\t")
	return true
}

var operators = map[byte]struct {
	op         Operation
	precedence int
}{
	'+': {Add, 1}, '-': {Subtract, 1}, '*': {Multiply, 2}, '/': {Divide, 2}, '^': {Power, 4},
}

// Left-associative operators stop before another operator of the same rank.
// A power includes another power in its right operand.
func (p *parser) expression(minimum int) (*apd.Decimal, error) {
	left, err := p.operand()
	if err != nil {
		return nil, err
	}
	for len(p.rest) > 0 {
		operator, ok := operators[p.rest[0]]
		if !ok || operator.precedence < minimum {
			break
		}
		p.take(p.rest[:1])
		next := operator.precedence + 1
		if operator.op == Power {
			next--
		}
		right, err := p.expression(next)
		if err != nil {
			return nil, err
		}
		left, err = Calculate(operator.op, left, right)
		if err != nil {
			return nil, err
		}
	}
	return left, nil
}

func (p *parser) operand() (*apd.Decimal, error) {
	p.terms++
	if p.terms > 128 {
		return nil, ErrSyntax
	}
	if p.take("-") {
		// Negation binds below power but above multiplication.
		value, err := p.expression(3)
		if err != nil {
			return nil, err
		}
		return Calculate(Subtract, apd.New(0, 0), value)
	}
	var function Operation
	if p.take("sqrt") {
		function = Sqrt
	} else if p.take("percent") {
		function = Percent
	}
	if p.take("(") {
		value, err := p.expression(0)
		if err != nil {
			return nil, err
		}
		if !p.take(")") {
			return nil, ErrSyntax
		}
		if function != "" {
			return Calculate(function, value, nil)
		}
		return value, nil
	}
	literal := number.FindString(p.rest)
	if function != "" || literal == "" {
		return nil, ErrSyntax
	}
	p.take(literal)
	return Parse(literal)
}
