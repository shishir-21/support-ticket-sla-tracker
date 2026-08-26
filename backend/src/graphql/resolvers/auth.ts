import {
  registerUser,
  type RegisterInput,
} from "../../services/auth.service";

interface RegisterArgs {
  input: RegisterInput;
}

export const authResolvers = {
  register: async (
    _parent: unknown,
    args: RegisterArgs,
  ) => {
    return registerUser(args.input);
  },
};
