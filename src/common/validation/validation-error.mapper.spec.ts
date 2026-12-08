import { describe, expect, it } from 'vitest';
import type { ValidationError } from 'class-validator';
import { mapValidationErrors } from './validation-error.mapper.js';

describe('mapValidationErrors', () => {
  it('should map a single validation error', () => {
    const errors: ValidationError[] = [
      {
        property: 'email',
        value: 'invalid-email',
        constraints: {
          isEmail: 'Email is invalid',
        },
      },
    ];

    const result = mapValidationErrors(errors);

    expect(result).toEqual([
      {
        detail: 'Email is invalid',
        pointer: '/email',
      },
    ]);
  });

  it('empty error', () => {
    const errors: ValidationError[] = [];

    const result = mapValidationErrors(errors);

    expect(result).toHaveLength(0);
  });

  it('multiple constraints on a single property', () => {
    const errors: ValidationError[] = [
      {
        property: 'name',
        value: '',
        constraints: {
          isNotEmpty: 'Name is required',
          minLength: 'Name is too short',
        },
      },
    ];

    const result = mapValidationErrors(errors);

    expect(result).toHaveLength(2);
    expect(result).toEqual([
      {
        detail: 'Name is required',
        pointer: '/name',
      },
      {
        detail: 'Name is too short',
        pointer: '/name',
      },
    ]);
  });

  it('nested error', () => {
    const errors: ValidationError[] = [
      {
        property: 'data',
        children: [
          {
            property: 'attributes',
            children: [
              {
                property: 'email',
                value: 'invalid',
                constraints: {
                  isEmail: 'Email is invalid',
                },
              },
            ],
          },
        ],
      },
    ];

    const result = mapValidationErrors(errors);

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual({
      detail: 'Email is invalid',
      pointer: '/data/attributes/email',
    });
  });

  it('missing value', () => {
    const errors: ValidationError[] = [
      {
        property: 'email',
        value: undefined,
        constraints: {
          isDefined: 'Email is required',
        },
      },
    ];

    const result = mapValidationErrors(errors);

    expect(result).toHaveLength(1);
    expect(result).toStrictEqual([
      {
        detail: 'Email is required',
        pointer: undefined,
      },
    ]);
  });

  it('several independent properties', () => {
    const errors: ValidationError[] = [
      {
        property: 'name',
        value: '',
        constraints: {
          isNotEmpty: 'Name is required',
        },
      },
      {
        property: 'email',
        value: 'invalid-email',
        constraints: {
          isEmail: 'Email is invalid',
        },
      },
    ];

    const result = mapValidationErrors(errors);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      detail: 'Name is required',
      pointer: '/name',
    });
    expect(result[1]).toEqual({
      detail: 'Email is invalid',
      pointer: '/email',
    });
  });
});
