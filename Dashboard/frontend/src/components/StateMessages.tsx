import { Alert, Button, Center, Spinner, Stack, Text } from "@chakra-ui/react";

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <Center py="10" gap="2" color="inkMuted" fontSize="sm">
      <Spinner size="sm" color="brand.600" />
      {label}
    </Center>
  );
}

export function ErrorMessage({ error, onRetry }: { error: Error; onRetry?: () => void }) {
  return (
    <Alert.Root status="error" variant="subtle" rounded="md" m="0">
      <Alert.Indicator />
      <Stack gap="1" flex="1">
        <Alert.Title>Something went wrong</Alert.Title>
        <Alert.Description fontSize="sm">{error.message}</Alert.Description>
      </Stack>
      {onRetry && (
        <Button size="xs" variant="outline" onClick={onRetry}>
          Retry
        </Button>
      )}
    </Alert.Root>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <Center py="10" px="4">
      <Text fontSize="sm" color="inkSubtle" textAlign="center">
        {children}
      </Text>
    </Center>
  );
}
