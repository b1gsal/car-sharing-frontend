import { FormControl, FormGroup } from '@angular/forms';
import { applyServerErrors, errorText, fieldsMatch, notBlank } from './form-errors';

describe('form errors', () => {
  const form = () =>
    new FormGroup(
      {
        email: new FormControl('', { nonNullable: true, validators: [notBlank] }),
        password: new FormControl('', { nonNullable: true }),
        repeatPassword: new FormControl('', { nonNullable: true }),
      },
      { validators: fieldsMatch('password', 'repeatPassword') },
    );

  it('treats whitespace as blank, like @NotBlank', () => {
    const f = form();
    f.controls.email.setValue('   ');
    expect(errorText(f.controls.email, true)).toBe('This field is required.');
  });

  it('flags mismatched passwords on the repeat field', () => {
    const f = form();
    f.patchValue({ password: 'a', repeatPassword: 'b' });
    expect(errorText(f.controls.repeatPassword, true)).toBe('Passwords don’t match.');
    f.controls.repeatPassword.setValue('a');
    expect(f.controls.repeatPassword.errors).toBeNull();
  });

  it('maps backend field errors and DTO-level errors onto controls', () => {
    const f = form();
    const rest = applyServerErrors(
      f,
      {
        status: 400,
        message: '',
        fieldErrors: { email: 'must be a well-formed email address', userRegisterRequestDto: "Fields don't match", other: 'x' },
      },
      'repeatPassword',
    );
    expect(errorText(f.controls.email, false)).toBe('must be a well-formed email address');
    expect(errorText(f.controls.repeatPassword, false)).toBe("Fields don't match");
    expect(rest).toEqual(['x']);
  });
});
