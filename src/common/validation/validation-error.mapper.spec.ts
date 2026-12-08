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

  it('should return an empty array when there are no errors', () => {
    const errors: ValidationError[] = [];

    const result = mapValidationErrors(errors);

    expect(result).toHaveLength(0);
  });

  it('should return multiple constraints on a single property', () => {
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

  it('should build a pointer for nested errors', () => {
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

    expect(result).toEqual([
      {
        detail: 'Email is invalid',
        pointer: '/data/attributes/email',
      },
    ]);
  });

  it('should return an undefined pointer for a missing value', () => {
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

    expect(result).toStrictEqual([
      {
        detail: 'Email is required',
        pointer: undefined,
      },
    ]);
  });

  it('should build a pointer for several independent properties', () => {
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

    expect(result).toEqual([
      {
        detail: 'Name is required',
        pointer: '/name',
      },
      {
        detail: 'Email is invalid',
        pointer: '/email',
      },
    ]);
  });
});
