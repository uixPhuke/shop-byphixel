import { AuthScreen, type AuthPageProps } from '@/components/auth-screen';

export default function SignUpPage(props: AuthPageProps) {
  return <AuthScreen {...props} register />;
}
