import { Box, Flex, HStack, Text } from "@chakra-ui/react";
import { Outlet } from "react-router";
import Sidebar from "./Sidebar";
import { USE_MOCK_DATA } from "../services/api";

export const HEADER_HEIGHT = "56px";

function Header() {
  return (
    <Flex
      as="header"
      h={HEADER_HEIGHT}
      px="5"
      align="center"
      justify="space-between"
      bg="panel"
      borderBottomWidth="1px"
      borderColor="line"
      position="sticky"
      top="0"
      zIndex="docked"
    >
      <HStack gap="2.5">
        <Box w="10px" h="10px" rounded="full" bg="risk.critical" />
        <Text fontWeight="600" fontSize="md" letterSpacing="-0.01em">
          Phishing Spot
        </Text>
        <Text fontSize="sm" color="inkSubtle" display={{ base: "none", md: "block" }}>
          Reported email triage
        </Text>
      </HStack>

      {USE_MOCK_DATA && (
        <Text fontSize="xs" color="inkMuted" borderWidth="1px" borderColor="line" px="2" py="0.5" rounded="sm">
          Offline sample data
        </Text>
      )}
    </Flex>
  );
}

export default function Layout() {
  return (
    <Box minH="100vh">
      <Header />
      <Flex>
        <Sidebar />
        <Box as="main" flex="1" minW="0" px={{ base: "4", md: "6" }} py="5">
          <Outlet />
        </Box>
      </Flex>
    </Box>
  );
}
