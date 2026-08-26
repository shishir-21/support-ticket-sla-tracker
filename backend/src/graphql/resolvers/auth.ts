import {
  registerUser,
  loginUser,
  type RegisterInput,
} from "../../services/auth.service";

interface RegisterArgs {
  input: RegisterInput;
}

interface LoginArgs { input: Pick<RegisterInput, "email" | "password">; }

export const authResolvers = {
  register: async (
    _parent: unknown,
    args: RegisterArgs,
  ) => {
    return registerUser(args.input);
  },
  login: async (_parent: unknown, args: LoginArgs) => loginUser(args.input),
};
