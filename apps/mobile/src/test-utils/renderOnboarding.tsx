/* Renders the real onboarding routes in expo-router's in-memory router, over a test mock store. */
import '@/i18n';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Text } from 'react-native';
import { renderRouter } from 'expo-router/testing-library';

import { WelcomeScreen } from '@/features/onboarding/screens/G01-Welcome';
import { SignInScreen } from '@/features/onboarding/screens/G02-SignIn';
import { OtpScreen } from '@/features/onboarding/screens/G03-Otp';
import { SetupClassScreen } from '@/features/onboarding/screens/G04-SetupClass';
import { SetupUpiScreen } from '@/features/onboarding/screens/G05-SetupUpi';
import { SetupBatchScreen } from '@/features/onboarding/screens/G06-SetupBatch';
import { SetupStudentsScreen } from '@/features/onboarding/screens/G07-SetupStudents';
import { LaunchRouter } from '@/features/onboarding/screens/G00-Launch';
import { createMockRepositories, createMockStore, type MockStore } from '@/repositories/mock';
import { RepositoryProvider } from '@/repositories/RepositoryProvider';

const Stub = (name: string) =>
  function StubScreen() {
    return <Text>{`STUB ${name}`}</Text>;
  };

export async function renderOnboarding(opts: { store?: MockStore; initialUrl?: string } = {}) {
  const store = opts.store ?? createMockStore();
  const repos = createMockRepositories(store);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } } });
  const result = await renderRouter(
    {
      index: LaunchRouter,
      '(onboarding)/welcome': WelcomeScreen,
      '(onboarding)/sign-in': SignInScreen,
      '(onboarding)/otp': OtpScreen,
      '(onboarding)/class': SetupClassScreen,
      '(onboarding)/upi': SetupUpiScreen,
      '(onboarding)/batch': SetupBatchScreen,
      '(onboarding)/students': SetupStudentsScreen,
      '(tabs)/home': Stub('home'),
      'import-contacts': Stub('import-contacts'),
      'student/new': Stub('student-new'),
      'debug/index': Stub('debug'),
    },
    {
      initialUrl: opts.initialUrl ?? '/',
      wrapper: ({ children }) => (
        <QueryClientProvider client={queryClient}>
          <RepositoryProvider repos={repos}>{children}</RepositoryProvider>
        </QueryClientProvider>
      ),
    },
  );
  return { ...result, store, repos, queryClient };
}
