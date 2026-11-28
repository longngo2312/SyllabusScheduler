import { useAuth } from "@/store/authStore";
import { useData } from "@/store/dataStore";

/** MainLayout redirects to /login as soon as the token is gone. */
export const useLogout = () => () => {
  useAuth.getState().logout();
  useData.setState({ courses: [], error: null });
};
