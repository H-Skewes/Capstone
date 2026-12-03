import { Badge, Box, Grid, HStack, Stack, Table, Tabs, Text } from "@chakra-ui/react";
import type { EmailDetails } from "../types/case";
import { defangUrl, formatBytes, formatLongDate } from "../utils/format";
import { Field } from "./Panel";
import { Empty } from "./StateMessages";

const RISKY_EXTENSIONS = /\.(docm|xlsm|pptm|exe|js|vbs|scr|iso|img|zip|rar|7z|html?|lnk|bat|ps1)$/i;

function parseAuthResults(email: EmailDetails): { name: string; result: string }[] {
  const header = email.headers.find((h) => h.name.toLowerCase() === "authentication-results");
  if (!header) return [];
  return ["spf", "dkim", "dmarc"].map((name) => {
    const match = header.value.match(new RegExp(`${name}=([a-z]+)`, "i"));
    return { name, result: match ? match[1].toLowerCase() : "none" };
  });
}

function AuthPill({ name, result }: { name: string; result: string }) {
  const palette = result === "pass" ? "green" : result === "fail" ? "red" : "gray";
  return (
    <Badge colorPalette={palette} variant="outline" size="sm" fontFamily="mono" textTransform="uppercase">
      {name} {result}
    </Badge>
  );
}

const mono = { fontFamily: "mono", fontSize: "xs" } as const;

export default function EmailPreview({ email }: { email: EmailDetails }) {
  const auth = parseAuthResults(email);
  const replyTo = email.headers.find((h) => h.name.toLowerCase() === "reply-to")?.value;
  const replyMismatch = replyTo && replyTo.toLowerCase() !== email.sender.toLowerCase();

  return (
    <Stack gap="4">
      <Grid templateColumns={{ base: "1fr", md: "1fr 1fr" }} gap="4">
        <Field label="From">
          <Text fontFamily="mono" fontSize="sm">{email.sender || "—"}</Text>
        </Field>
        <Field label="Sender domain">
          <Text fontFamily="mono" fontSize="sm">{email.sender_domain || "—"}</Text>
        </Field>
        <Field label="Received">{formatLongDate(email.received_time)}</Field>
        <Field label="Reply-To">
          <HStack gap="2" wrap="wrap">
            <Text fontFamily="mono" fontSize="sm">{replyTo ?? "—"}</Text>
            {replyMismatch && (
              <Badge colorPalette="orange" variant="subtle" size="sm">
                differs from sender
              </Badge>
            )}
          </HStack>
        </Field>
        <Field label="Message ID">
          <Text fontFamily="mono" fontSize="xs" color="inkMuted">{email.message_id || "—"}</Text>
        </Field>
        <Field label="Authentication">
          {auth.length ? (
            <HStack gap="1.5" wrap="wrap">
              {auth.map((a) => (
                <AuthPill key={a.name} {...a} />
              ))}
            </HStack>
          ) : (
            "No Authentication-Results header"
          )}
        </Field>
      </Grid>

      <Tabs.Root defaultValue="body" variant="line" size="sm" lazyMount>
        <Tabs.List>
          <Tabs.Trigger value="body">Body</Tabs.Trigger>
          <Tabs.Trigger value="urls">URLs ({email.urls.length})</Tabs.Trigger>
          <Tabs.Trigger value="attachments">Attachments ({email.attachments.length})</Tabs.Trigger>
          <Tabs.Trigger value="headers">Headers ({email.headers.length})</Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="body">
          <Box
            as="pre"
            whiteSpace="pre-wrap"
            wordBreak="break-word"
            fontFamily="mono"
            fontSize="sm"
            lineHeight="1.6"
            bg="#fafbfc"
            borderWidth="1px"
            borderColor="line"
            rounded="md"
            p="4"
            maxH="320px"
            overflowY="auto"
          >
            {email.body || "(empty body)"}
          </Box>
        </Tabs.Content>

        <Tabs.Content value="urls">
          {email.urls.length === 0 ? (
            <Empty>No URLs were found in this email.</Empty>
          ) : (
            <Stack gap="2">
              <Text fontSize="xs" color="inkSubtle">
                Links are defanged and not clickable.
              </Text>
              {email.urls.map((url) => (
                <Box key={url} {...mono} p="2.5" bg="#fafbfc" borderWidth="1px" borderColor="line" rounded="md" wordBreak="break-all">
                  {defangUrl(url)}
                </Box>
              ))}
            </Stack>
          )}
        </Tabs.Content>

        <Tabs.Content value="attachments">
          {email.attachments.length === 0 ? (
            <Empty>No attachments.</Empty>
          ) : (
            <Table.Root size="sm" variant="outline">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Name</Table.ColumnHeader>
                  <Table.ColumnHeader>Type</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Size</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {email.attachments.map((a) => (
                  <Table.Row key={a.id || a.name}>
                    <Table.Cell>
                      <HStack gap="2">
                        <Text {...mono} fontSize="sm">{a.name}</Text>
                        {RISKY_EXTENSIONS.test(a.name) && (
                          <Badge colorPalette="red" variant="subtle" size="sm">
                            risky type
                          </Badge>
                        )}
                        {a.is_inline && <Badge size="sm">inline</Badge>}
                      </HStack>
                    </Table.Cell>
                    <Table.Cell {...mono} color="inkMuted">{a.content_type}</Table.Cell>
                    <Table.Cell {...mono} textAlign="end">{formatBytes(a.size)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Tabs.Content>

        <Tabs.Content value="headers">
          {email.headers.length === 0 ? (
            <Empty>No headers were captured.</Empty>
          ) : (
            <Table.Root size="sm" variant="outline">
              <Table.Body>
                {email.headers.map((h, i) => (
                  <Table.Row key={`${h.name}-${i}`}>
                    <Table.Cell w="200px" {...mono} color="inkMuted" verticalAlign="top">
                      {h.name}
                    </Table.Cell>
                    <Table.Cell {...mono} wordBreak="break-all">
                      {h.value}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          )}
        </Tabs.Content>
      </Tabs.Root>
    </Stack>
  );
}
