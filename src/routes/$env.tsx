import {
  createFileRoute,
  type ErrorComponentProps,
  notFound,
  Outlet,
  useRouter,
} from "@tanstack/react-router";

import { EnvFrame } from "@/components/shell/env-frame";
import { Button } from "@/components/ui/button";
import { getEnvironment, isEnvId } from "@/lib/registry/environments";

export const Route = createFileRoute("/$env")({
  beforeLoad: ({ params }) => {
    if (!isEnvId(params.env)) throw notFound();
  },
  component: EnvironmentLayout,
  errorComponent: EnvironmentError,
});

function EnvironmentLayout() {
  const { env } = Route.useParams();
  const environment = getEnvironment(env);
  if (!environment) return null;
  return (
    <EnvFrame environment={environment}>
      <Outlet />
    </EnvFrame>
  );
}

function EnvironmentError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6 text-center">
      <div className="max-w-md">
        <p className="eyebrow">Something went wrong</p>
        <h1 className="headline mt-3 text-3xl">This screen did not load</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          The rest of Trinity Omni is still available. You can try this screen again.
        </p>
        <Button
          className="mt-6"
          onClick={() => {
            void router.invalidate();
            reset();
          }}
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
