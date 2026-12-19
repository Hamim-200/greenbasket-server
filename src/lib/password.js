// Same rule as the Register form: at least 6 characters, one uppercase, one lowercase.
export const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z]).{6,}$/;
export const PASSWORD_MESSAGE =
  "Password must be at least 6 characters and include an uppercase and a lowercase letter";
