import { Text, View } from "nitro-ui-renderer";
import { uuidv4 } from "../../mobile/src/lib/uuid";

export function App() {
  return (
    <View layout={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text fontSize={28}>T3 Code</Text>
      <Text color={0x666666ff} layout={{ marginTop: 8 }}>
        {uuidv4()}
      </Text>
    </View>
  );
}
