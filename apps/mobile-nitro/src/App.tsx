import { Text, View } from "nitro-ui-renderer";
import { connectionAtomRuntime } from "../../mobile/src/connection/runtime";

export function App() {
  return (
    <View layout={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text fontSize={28}>T3 Code</Text>
      <Text color={0x666666ff} layout={{ marginTop: 8 }}>
        {connectionAtomRuntime === undefined ? "No connection runtime" : "Connection runtime ready"}
      </Text>
    </View>
  );
}
