import React from "react";
 
import { sepolia } from "@starknet-react/chains";
import {
  StarknetConfig,
  ready,
  braavos,
  useInjectedConnectors,
  voyager,
  jsonRpcProvider
} from "@starknet-react/core";

function rpc() {
  return {
    nodeUrl: 'https://ztarknet-madara.d.karnot.xyz'
  }
}
 
export function StarknetProvider({ children }: { children: React.ReactNode }) {
  const { connectors } = useInjectedConnectors({
    recommended: [ready(), braavos()],
  });

  const provider = jsonRpcProvider({ rpc })
 
  return (
    <StarknetConfig
      chains={[sepolia]}
      provider={provider}
      connectors={connectors}
      explorer={voyager}
    >
      {children}
    </StarknetConfig>
  );
}