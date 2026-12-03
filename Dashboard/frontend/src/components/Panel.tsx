import { Box, Flex, Heading, HStack, Text, type BoxProps } from "@chakra-ui/react";
import type { ReactNode } from "react";

interface PanelProps extends Omit<BoxProps, "title"> {
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  flush?: boolean;
}

export default function Panel({ title, meta, actions, children, flush, ...rest }: PanelProps) {
  return (
    <Box bg="panel" borderWidth="1px" borderColor="line" rounded="md" display="flex" flexDirection="column" minH="0" {...rest}>
      <Flex px="4" py="3" align="center" justify="space-between" gap="3" borderBottomWidth="1px" borderColor="line">
        <HStack gap="2" minW="0">
          <Heading as="h2" fontSize="sm" fontWeight="600">
            {title}
          </Heading>
          {meta && (
            <Text fontSize="xs" color="inkSubtle" fontFamily="mono">
              {meta}
            </Text>
          )}
        </HStack>
        {actions}
      </Flex>
      <Box p={flush ? "0" : "4"} flex="1" minH="0" display="flex" flexDirection="column">
        {children}
      </Box>
    </Box>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Box minW="0">
      <Text fontSize="xs" color="inkSubtle" mb="0.5">
        {label}
      </Text>
      <Box fontSize="sm" color="ink" wordBreak="break-word">
        {children}
      </Box>
    </Box>
  );
}
