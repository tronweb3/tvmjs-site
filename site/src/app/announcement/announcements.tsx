import { ReactNode } from 'react';
import { RELEASES_URL, NPM_ORG_URL } from '@/lib/config';

export type AnnouncementItem = {
  time: string;
  title: string;
  version: string;
  content: ReactNode;
  imgList?: string[];
  detailContent?: string;
};

export function NpmPackage({ name }: { name: string }) {
  return (
    <a
      className="text-blue hover:underline"
      href={`https://www.npmjs.com/package/${name}`}
      onClick={(e) => e.stopPropagation()}
    >
      {name}
    </a>
  );
}

/**
 * Release announcements rendered on the site, listed newest first. Keep version summaries,
 * breaking changes and package versions in step with the matching `docs/releases/vX.Y.Z.md`
 * release notes and `site/src/app/roadmap/milestones.ts`.
 */
export const ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    time: 'December 16, 2026',
    title: 'TVMJS 1.3.0 — diagnostic tracing, java-tron v4.8.2.3 parity and hardening',
    version: '1.3.0',
    content: (
      <p>
        Adds lightweight diagnostic transaction tracing to <NpmPackage name="@tvmjs/client" />, expands{' '}
        <code>java-tron v4.8.2.3</code> compatibility across <NpmPackage name="@tvmjs/tvm" /> and{' '}
        <NpmPackage name="@tvmjs/common" /> with <code>forkVersion</code>, opt-in Proposals 89/95/97/99 and
        whole-transaction <code>OUT_OF_TIME</code> guards, and hardens permissions, state management, tries and
        consensus locking.
      </p>
    ),
    detailContent: `
## What's in 1.3.0

1.3.0 adds lightweight diagnostic transaction tracing to \`@tvmjs/client\`, expands \`java-tron v4.8.2.3\` execution, precompile, proposal and resource-settlement compatibility backed by captured Java differential tests, introduces \`Common.forkVersion\` and whole-transaction \`OUT_OF_TIME\` guards, and hardens account permissions, state managers, tries and consensus locking across the monorepo.

## Diagnostic transaction tracing (\`@tvmjs/client\`)

\`@tvmjs/client@1.1.0\` introduces \`{ tracer: 'diagnostic' }\` (\`schemaVersion: '1.0.0'\`) on \`debug_traceTransaction\` while keeping \`structLogger\` as the default:

\`\`\`bash
curl http://127.0.0.1:9090/tre \\
  --header 'content-type: application/json' \\
  --data '{"jsonrpc":"2.0","id":1,"method":"debug_traceTransaction","params":["0x<txid>",{"tracer":"diagnostic","tracerConfig":{"includeCalls":true}}]}'
\`\`\`

- Returns structured execution \`status\` (\`'SUCCESS' | 'FAILED'\`) and outcome \`code\` (\`'SUCCESS'\`, \`'REVERT'\`, \`'OUT_OF_ENERGY'\`, \`'OUT_OF_TIME'\`, VM exceptions), Energy breakdown and receipt billing, execution metrics, call frame trees, and decoded \`Error(string)\` / \`Panic(uint256)\` / custom revert payloads with failing opcode locations.
- Bounds per-node replay concurrency with a serialized FIFO queue (up to 32 waiting), configurable allocation budget (\`runtime.maxTraceBytes\`, default 32 MiB), cancellable timeouts, and typed \`TraceError\` reasons (\`TIMEOUT\`, \`BUDGET\`, \`QUEUE_FULL\`, \`UNAVAILABLE\`, \`REPLAY\`).
- Supports strict \`NodeNext\` TypeScript consumers (\`skipLibCheck: false\`) and declaration emit.

## java-tron v4.8.2.3 compatibility

- **Fork-version tracking (\`@tvmjs/common@1.3.0\`):** Adds \`forkVersion\` (default \`'4.8.2.3'\`), \`Common.forkVersion()\` and \`Common.isForkVersionPassed()\`.
- **Proposals 89, 95, 96, 97 and 99:** Adds opt-in Proposal 89 (\`ALLOW_TVM_BLOB\` zero-valued \`BLOBHASH\`/\`BLOBBASEFEE\`), Proposal 95 (\`ALLOW_TVM_PRAGUE\` \`BlockHashHistory\` contract in \`@tvmjs/client\`), Proposal 97 (\`ALLOW_HARDEN_RESOURCE_CALCULATION\`), and Proposal 99 (\`ALLOW_OPTIMIZE_TVM_STORAGE\`), while Proposal 96 (\`ALLOW_TVM_OSAKA\`) directly gates \`CLZ\`, TIP-7883 \`MODEXP\`, \`P256VERIFY\` (\`0x100\`), and TIP-854 \`0x09\`/\`0x0a\` calldata validation in TVM.
- **Whole-transaction \`OUT_OF_TIME\` guards (\`@tvmjs/tvm@1.3.0\`):** Reproduces java-tron transaction-wide aborts (\`TronOutOfTimeError\` / \`TVMError.errorMessages.OUT_OF_TIME\`) for duplicate \`0x0a\` signers (\`4.7.1\`), legacy oversized \`MODEXP\` exponents (\`4.8.1.1\`), \`SELFDESTRUCT\` to an already self-destructed beneficiary (\`4.8.2.2\`), and top-level deployments carrying \`contractHashFields: true\` (\`4.8.2.2\`, any outcome except \`REVERT\` when the code deposit is affordable).
- **Local resource settlement (\`@tvmjs/client@1.1.0\`):** Adds opt-in adaptive global Energy (\`allowAdaptiveEnergy\`), transaction fee pool (\`allowTransactionFeePool\`), shared free bandwidth (\`publicNetLimit\`), and Stake 2.0 / bandwidth / account-creation settlement aligned with captured Java transactions.

## Compatibility notes

- **\`CALLTOKEN\` rejects \`tokenId == 0\`:** \`CALLTOKEN\` now traps with \`INVALID_TOKENID\` when \`tokenId == 0\`, even if \`tokenValue == 0\`.
- **\`debug_storageRangeAt\` cursors:** Row keys and \`nextKey\` now use 48-byte full-slot synthetic cursors (96 hex digits without \`0x\`). Restart pagination with \`startKey: null\` after upgrading.
- **Strict validation and state roots:** \`wallet/broadcasthex\` strictly rejects invalid UTF-8 and malformed protobuf permission/parameter encodings; default account permissions now contribute to genesis state roots in \`@tvmjs/client\`; \`@tvmjs/mpt\` omits explicit zero-valued genesis storage slots and throws on missing nodes during \`walkAllNodes()\` / \`walkAllValueNodes()\`.

## Hardening and stability

- **Permissions & state:** Exact \`int64\` (\`number | bigint\`) permission thresholds and weights, \`createDefaultTronPermissions()\`, \`MerkleStateManager.adoptState()\`, root-scoped persisted TRC-10 token registries, and journal checkpoint baseline tracking across \`runTx()\`, \`runBlock()\` and \`BlockBuilder\`.
- **Consensus & tries:** Consistent chain-before-consensus locking, atomic per-hash Clique snapshots, explicit iterator lock contexts for non-ALS environments, and hardened MPT/binary-tree checkpoint concurrency and pruning.
- **Differential testing & stability tooling:** Validated against hundreds of captured \`java-tron v4.8.2.3\` reference cases across Node and Chromium, added a four-hour HTTP stability test harness in \`@tvmjs/client\`, and resolved high-severity dependency audit findings.

## Packages

\`@tvmjs/blockchain\`, \`@tvmjs/common\`, \`@tvmjs/statemanager\`, \`@tvmjs/tvm\` and \`@tvmjs/util\` move to 1.3.0. \`@tvmjs/binarytree\`, \`@tvmjs/block\`, \`@tvmjs/tx\` and \`@tvmjs/vm\` are 1.2.1. \`@tvmjs/client\` is 1.1.0. \`@tvmjs/mpt\` is 1.0.3. \`@tvmjs/rlp\` remains 1.0.0.
`,
  },
  {
    time: 'October 14, 2026',
    title: 'TVMJS 1.2.0 — TRON client, energy alignment and execution profiles',
    version: '1.2.0',
    content: (
      <p>
        Introduces <NpmPackage name="@tvmjs/client" /> for local TRON development node simulation, aligns Energy and
        storage pricing with java-tron by removing Ethereum EIP-2929 warm/cold access costs, decouples unsupported
        Ethereum mechanisms into standalone TRON execution profiles, and preserves 64-bit TRC-10 token ID precision.
      </p>
    ),
    detailContent: `
## What's in 1.2.0

1.2.0 introduces \`@tvmjs/client\`, a standalone in-memory TRON development node that serves the TRON HTTP REST API (\`/wallet/*\`), advances Energy and state alignment with \`java-tron\` for implemented execution paths by removing Ethereum's EIP-2929 warm/cold storage pricing, establishes independent TRON execution profiles by removing unsupported Ethereum legacy mechanisms, preserves 64-bit TRC-10 token ID precision, and delivers an experimental \`java-tron\` RPC client PoC.

## Local TRON development node (\`@tvmjs/client\`)

\`@tvmjs/client\` provides a local TRON development node with pre-funded accounts, immediate and interval mining, and the standard TRON HTTP REST API:

\`\`\`bash
# Option A: Install locally in your project
npm install --save-dev @tvmjs/client
npx tvmjs

# Option B: Run directly via npx without local install
npx --package=@tvmjs/client tvmjs
\`\`\`

The client listens at \`http://127.0.0.1:9090\` by default. You can query the head block via curl:

\`\`\`bash
curl http://127.0.0.1:9090/wallet/getnowblock
\`\`\`

Or embed \`TronNode\` and \`TronProvider\` directly into JavaScript and TypeScript test suites.

## Breaking changes

- **Warm/cold storage access pricing removed.** EIP-2929 pricing has been removed; account access, storage operations (\`SLOAD\`/\`SSTORE\`), \`CALL\`/\`CALLTOKEN\`, \`SELFDESTRUCT\` and refund behavior now align with \`java-tron\` Energy rules for implemented execution paths and verified scenarios (dynamic penalties, version-1 contracts and full on-chain resource models remain outside local simulation). Access lists remain diagnostic metadata and do not alter execution costs.
- **Unsupported Ethereum features removed.** EIP-7702 authorization processing and delegated senders, EIP-4788 Beacon root processing, Blob transactions (Type \`0x03\`), and contract size options (\`allowUnlimitedContractSize\`, \`allowUnlimitedInitCodeSize\`) have been removed. \`generateTxReceipt()\` now takes four arguments.
- **Standalone TRON execution profiles.** \`TronMainnet\`, \`TronNile\` and \`TronShasta\` presets are pure TRON execution profiles without Ethereum hardfork scheduling or block reward defaults. Conflicting \`Common\` settings across \`VM\` and \`TVM\` initialization and Ethereum configurations (including legacy \`new Common({ chain: Mainnet, hardfork: 'tron' })\`) are strictly rejected.

## TRC-10 token ID precision

TRC-10 token IDs now retain full 64-bit precision (\`bigint\`) across transactions, account balances, serialization and state management, preventing collisions above JavaScript's safe-integer range (\`Number.MAX_SAFE_INTEGER\`).

## Tested java-tron parity

- 71 measured \`java-tron\` execution cases verified with signed local transactions across both StateManagers.
- Obsolete Ethereum fixture runners and execution-spec submodules retired in favor of pinned TRON Solidity fixtures.

## Packages

\`@tvmjs/client\` is 1.0.0. \`@tvmjs/binarytree\`, \`@tvmjs/block\`, \`@tvmjs/blockchain\`, \`@tvmjs/common\`, \`@tvmjs/statemanager\`, \`@tvmjs/tvm\`, \`@tvmjs/tx\`, \`@tvmjs/util\` and \`@tvmjs/vm\` move to 1.2.0. \`@tvmjs/mpt\` is 1.0.2. \`@tvmjs/rlp\` remains 1.0.0.
`,
  },
  {
    time: 'September 10, 2026',
    title: 'TVMJS 1.1.0 — java-tron execution parity',
    version: '1.1.0',
    content: (
      <p>
        <NpmPackage name="@tvmjs/tvm" />, <NpmPackage name="@tvmjs/vm" />, <NpmPackage name="@tvmjs/common" /> and{' '}
        <NpmPackage name="@tvmjs/util" /> move to 1.1.0. Contract address derivation, energy forwarding and the account
        model now follow java-tron, TRON chain presets ship with real chainIds, and failed executions roll back
        completely.
      </p>
    ),
    detailContent: `
## What's in 1.1.0

1.1.0 is about matching java-tron rather than approximating it. Address derivation, energy
forwarding, deployment limits and proposal gating now follow the reference client, and the
execution path was reworked so a failure cannot leave partial state behind.

## Breaking changes

- **The default chain is now TRON.** Without an explicit \`Common\`, \`createVM()\` and \`createTVM()\`
  use the execution-only \`TronMainnet\` preset (chainId 728126428, hardfork \`tron\`) instead of
  Ethereum Mainnet. Pass \`new Common({ chain: Mainnet })\` for Ethereum rules. The legacy
  \`new Common({ chain: Mainnet, hardfork: 'tron' })\` form still works and is normalised to
  \`TronMainnet\`, but new code should use \`TronMainnet\` directly.
- **\`generateAddress2()\` is Ethereum again.** It returns to EIP-1014's \`0xff\` preimage; TRON CREATE2
  moves to the new \`generateTronAddress2()\`. Code written against 1.0.0 that called
  \`generateAddress2()\` for TRON addresses must migrate.
- **TRON deployments need a transaction ID.** Top-level deployments and internal CREATE derive their
  address from the root transaction ID, so \`rootTransactionId\` is required. \`runTx()\` falls back to
  the signed transaction hash by default; set \`TronTransactionIdPolicy\` to \`require-explicit\` for
  real-chain replay.
- **Chain-bound transactions must match the VM.** EIP-155 and typed transactions whose chainId differs
  from the VM are rejected — construct them with the VM's \`Common\`, for example
  \`createLegacyTx(data, { common: vm.common })\`. Unprotected legacy transactions are still accepted.

## java-tron parity

- Top-level deployments and internal CREATE derive addresses from the root transaction ID and the
  21-byte owner address; CREATE/CREATE2 return the 21-byte TRON representation on the stack while
  internal account addresses stay 20 bytes.
- The shared TRON internal nonce advances across nested CALL, CREATE and CREATE2, on CREATE/CREATE2
  collisions, and on every nested \`SELFDESTRUCT\`.
- Version-0 CALL and CREATE forward the full available energy, matching java-tron rather than
  Ethereum's EIP-150 rule.
- \`SELFDESTRUCT\` charges new-account energy when the beneficiary does not exist, regardless of the
  transferred value, and does not charge for an existing empty account.
- \`CALLTOKEN\` and \`TOKENBALANCE\` validate only the TRC-10 token ID range, so valid but unissued IDs
  continue or return zero rather than failing.
- Ethereum's EIP-170 runtime-size and EIP-3860 initcode limits no longer apply on TRON chain profiles.

## TRON chain configuration

- New execution-only presets \`TronMainnet\`, \`TronNile\` and \`TronShasta\` (chainIds 728126428,
  3448148188 and 2494104990) plus a \`createTronChainIdCommon(network, opts?)\` factory. These carry
  execution rules only — they are not complete network configurations.
- \`Common.isTron()\` reports TRON chain-level behaviour even when a preset selects an earlier hardfork.
- \`activatedProposals\`, \`Common.activatedProposals()\` and \`Common.isActivatedProposal(id)\` gate
  Proposal 95 (\`ALLOW_TVM_PRAGUE\`) and 96 (\`ALLOW_TVM_OSAKA\`); Proposal 96 drives the TIP-854
  calldata-shape rules on the \`0x09\` and \`0x0a\` precompiles.

## Execution atomicity

- A failure in \`runCall()\` — including one thrown from a hook — reverts the caller nonce and balance,
  created accounts, the journal, transient storage and block-level access-list checkpoints.
- \`runBlock()\` reverts the whole block checkpoint when request accumulation, state-root generation or
  pre-commit validation fails after transactions have executed.
- Journal checkpoint, commit and revert bookkeeping stays aligned when the underlying StateManager
  rejects, and transient rollback failures are retried without leaking caller state.
- Public \`runCall()\` and \`runCode()\` executions are serialised, so overlapping calls cannot overwrite
  shared transaction, block, state-manager and journal context.
- Event listeners keep their registration order, \`once()\` semantics and custom context, including
  listeners that throw.

## New APIs

- Address conversion in \`@tvmjs/util\`: \`toTronHexAddress\`, \`fromTronHexAddress\`, \`toTronBase58Address\`,
  \`fromTronBase58Address\` and \`isValidTronBase58Address\` (Base58Check), cross-validated against
  TronWeb 6.3.0.
- \`generateTronCreateAddress(rootTransactionId, nonce)\` and \`generateTronAddress2()\` for
  java-tron-compatible derivation.
- \`TronTransactionIdPolicy\` with \`fallback-to-tx-hash\` (default) and \`require-explicit\` modes, forwarded
  through \`runTx()\`, \`runBlock()\` and the block builders.

## Hardening

- TRON signature precompiles check the signature count before extraction and always read fixed 65-byte
  signatures, so a caller-controlled ABI length word cannot drive an oversized allocation.
- EIP-1186 account proofs are bound to the StateManager state root and storage proofs to the
  authenticated account storage root; proofs for nonexistent accounts are rejected.
- MPT and binary-tree checkpoint reads stay coherent with the optional LRU cache, so speculative writes
  cannot be masked by stale cached values.
- Token fields are rejected on EIP-2930, EIP-1559, EIP-4844 and EIP-7702 transactions, which do not
  carry them in their signing payload; TRC-10 transaction-level transfers remain on the signed legacy
  format.
- Dependency updates for known vulnerabilities (vitest, js-yaml, nanoid).

## Versions

\`@tvmjs/common\`, \`@tvmjs/tvm\`, \`@tvmjs/util\` and \`@tvmjs/vm\` are 1.1.0. \`@tvmjs/block\`,
\`@tvmjs/blockchain\`, \`@tvmjs/binarytree\`, \`@tvmjs/mpt\`, \`@tvmjs/statemanager\` and \`@tvmjs/tx\` are 1.0.1.
`,
  },
  {
    time: 'June 3, 2026',
    title: 'TVMJS 1.0.0 — the TRON Virtual Machine in TypeScript',
    version: '1.0.0',
    content: (
      <p>
        The first release of TVMJS. Eleven packages, led by <NpmPackage name="@tvmjs/vm" /> and{' '}
        <NpmPackage name="@tvmjs/tvm" />, are{' '}
        <a className="text-blue hover:underline" href={NPM_ORG_URL} onClick={(e) => e.stopPropagation()}>
          published on npm
        </a>{' '}
        and execute TRON contract bytecode in JavaScript and TypeScript — no node required.
      </p>
    ),
    detailContent: `
## What's in 1.0.0

TVMJS implements the TRON Virtual Machine as a set of modular packages, so a dApp, a test suite or a
tool can run TRON contract bytecode wherever JavaScript runs — locally, in CI, or in the browser.

### TRC-10 token operations
- Five TRON opcodes: \`CALLTOKEN\` (0xd0), \`TOKENBALANCE\` (0xd1), \`CALLTOKENVALUE\` (0xd2),
  \`CALLTOKENID\` (0xd3) and \`ISCONTRACT\` (0xd4).
- Contract calls can attach a TRC-10 token, and contract code can read token balances directly from
  bytecode.

### Signature and permission precompiles
- \`BatchValidateSign\` (0x09) verifies a batch of signatures in a single call.
- \`ValidateMultiSign\` (0x0a) checks a multi-signature permission.
- TRON's own \`RIPEMD-160\` (0x03, double hash) and TVM variants at 0x20003 and 0x20009 (\`BLAKE2F\`).

### TRON account model
- Accounts carry TRC-10 asset balances next to their TRX balance.
- Permissions are split into Owner / Active / Witness with configurable thresholds.
- \`CREATE2\` derives addresses using TRON's \`0x41\` prefix.

### Energy metering
- Execution is metered in energy rather than gas.
- 64-slot stack.
- An energy cost is defined for every opcode, and contract deployment costs \`200 × code length\`.

## Packages

| Package | Description |
|---|---|
| \`@tvmjs/tvm\` | Bytecode interpreter — TRON opcodes, energy, precompiles |
| \`@tvmjs/vm\` | Execution context: runs transactions and blocks |
| \`@tvmjs/tx\` | Transaction types, including TRC-10 transfer fields |
| \`@tvmjs/common\` | Chain and hardfork configuration |
| \`@tvmjs/statemanager\` | Account and storage state |
| \`@tvmjs/blockchain\` | Blockchain data structure and block management |
| \`@tvmjs/block\` | Block and block header types |
| \`@tvmjs/mpt\` | Merkle Patricia Trie |
| \`@tvmjs/binarytree\` | Binary tree data structure |
| \`@tvmjs/rlp\` | RLP encoding and decoding |
| \`@tvmjs/util\` | Shared utilities, account types, address helpers |

## Getting started

\`\`\`shell
npm install @tvmjs/vm @tvmjs/tvm
\`\`\`

## Requirements

- Node.js >= 20
- npm >= 10

## License

Distributed under the [MPL-2.0](https://mozilla.org/MPL/2.0/) license.
`,
  },
];

export function getAnnouncementDetailHref(version: string, isDev: boolean) {
  return isDev ? `/announcement/${version}` : `/announcement/${version}.html`;
}

/**
 * Release notes link to the repository's releases index rather than a per-version tag —
 * the tag URLs are not published for every release.
 */
export function getReleaseNoteHref() {
  return RELEASES_URL;
}
