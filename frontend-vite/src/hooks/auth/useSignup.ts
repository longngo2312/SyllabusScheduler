import { signup } from "@/services/api";
import { useAuthRequest } from "./useLogin";

export const useSignup = () => useAuthRequest(signup);
