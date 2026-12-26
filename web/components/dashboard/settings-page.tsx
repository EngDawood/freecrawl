'use client';

import { Button } from '@freecrawl/ui/components/ui/button';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import {
  useEndOtherSessions,
  useMeta,
  useSessions,
} from '@/query/dashboard.client';
import {
  DashboardPage,
  DataTable,
  Loaded,
  Section,
  StatusBadge,
} from './blocks';

const Code = ({ children }: { children: string }) => (
  <code className="font-mono text-[12.5px]">{children}</code>
);

export function SettingsPage() {
  const meta = useMeta();
  const sessions = useSessions();
  const endOthers = useEndOtherSessions();

  return (
    <DashboardPage title="Settings">
      <Section
        action={<StatusBadge tone="good">Login required</StatusBadge>}
        text={
          <>
            Clients with an API key, MCP clients that logged in with the access
            password, and tokens signed with <Code>JWT_SECRET</Code>.
          </>
        }
        title="Who can use the server"
      />
      <Section
        text={
          <>
            Everyone who knows the access password, and they see and change
            everything. It is the <Code>MCP_OAUTH_PASSWORD</Code> secret. A new
            password does not end logins that are already running.
          </>
        }
        title="Who can log in"
      />
      <Loaded query={meta}>
        {({ activityLogs }) => (
          <Section
            action={
              <StatusBadge tone={activityLogs ? 'good' : 'plain'}>
                {activityLogs ? 'On' : 'Off'}
              </StatusBadge>
            }
            text={
              <>
                Stores the URLs and results of read and links requests, for the
                Logs page. Change <Code>ENABLE_ACTIVITY_LOGS</Code> in{' '}
                <Code>worker/wrangler.jsonc</Code>, then deploy. The Usage page
                only counts calls and works either way.
              </>
            }
            title="Request logs"
          />
        )}
      </Loaded>
      <Loaded query={sessions}>
        {(all) => (
          <Section
            action={
              all.length > 1 && (
                <Button
                  disabled={endOthers.isPending}
                  onClick={() =>
                    endOthers.mutate(undefined, {
                      onSuccess: () =>
                        toast.success('Other browsers are logged out'),
                    })
                  }
                  variant="outline"
                >
                  Log out all others
                </Button>
              )
            }
            text="A login lasts 7 days."
            title="Logged-in browsers"
          >
            <DataTable
              columns={[
                {
                  title: 'Since',
                  cell: ({ createdAt }) =>
                    formatDistanceToNow(new Date(createdAt), {
                      addSuffix: true,
                    }),
                },
                {
                  title: 'Browser',
                  numeric: true,
                  cell: ({ current }) =>
                    current ? (
                      <StatusBadge tone="good">This browser</StatusBadge>
                    ) : (
                      'Another browser'
                    ),
                },
              ]}
              rowKey={({ createdAt }) => createdAt}
              rows={all}
            />
          </Section>
        )}
      </Loaded>
    </DashboardPage>
  );
}
