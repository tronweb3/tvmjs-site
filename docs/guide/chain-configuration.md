# Chain Configuration

`@tvmjs/common` decides which rules the VM executes under: which TRON network preset, which active
network proposals, and which explicit EIPs and TIPs are enabled (with the hardfork fixed to `'tron'`).

## The default is TRON

Since 1.1.0, `createVM()` and `createTVM()` with no explicit `Common` use the execution-only
`TronMainnet` configuration — chainId `728126428`, hardfork `tron`.

```ts
import { createVM } from '@tvmjs/vm';

// TronMainnet rules, chainId 728126428
const vm = await createVM();
```

TVMJS targets TRON execution exclusively. Starting with 1.2.0, inherited Ethereum execution configurations
and legacy normalisation paths are no longer supported. For Ethereum execution, use upstream `@ethereumjs/vm`.
See [Migrating from EthereumJS](/guide/migrating-from-ethereumjs) for behavioural differences.

::: danger Breaking change in 1.2.0
TVMJS 1.2.0 establishes independent TRON execution profiles. Any Ethereum configuration (such as
`new Common({ chain: Mainnet })`) as well as legacy combinations like
`new Common({ chain: Mainnet, hardfork: 'tron' })` are strictly rejected with an exception during
initialization.

Code targeting TRON must use the TRON chain presets (`TronMainnet`, `TronNile`, `TronShasta`) or
`createTronChainIdCommon()`. See [v1.2.0](/releases/v1.2.0).
:::

## TRON chain presets

| Preset        | chainId      |
| ------------- | ------------ |
| `TronMainnet` | `728126428`  |
| `TronNile`    | `3448148188` |
| `TronShasta`  | `2494104990` |

```ts
import { Common, TronNile } from '@tvmjs/common';

const common = new Common({ chain: TronNile });
```

A factory is available when the network is chosen at runtime:

```ts
import { createTronChainIdCommon } from '@tvmjs/common';

const common = createTronChainIdCommon('nile');
```

::: danger Execution-only presets
These presets provide chainId and local execution settings **only**, without inherited Ethereum consensus
or block reward defaults, and contain no peer-discovery data.

Use them for `Common.chainId()`, the `CHAINID` opcode and controlled local execution. Do **not** use
them for TRON genesis validation, consensus or block validation, chain synchronisation, or P2P
discovery.
:::

## Detecting TRON behaviour

`Common.isTron()` reports whether execution is running under TRON execution rules (address derivation,
energy forwarding, lifted size limits, and TRON precompiles):

```ts
if (common.isTron()) {
  // TRON address derivation, energy forwarding, no EIP-170/3860 size limits …
}
```

## Fork version

Some `java-tron` rules are gated by node fork versions (`ForkController`) rather than governance
proposals. Configure `forkVersion` on `Common` (default `'4.8.2.3'`, exported as
`DEFAULT_FORK_VERSION`), and query it with `forkVersion()` or `isForkVersionPassed()`:

```ts
import { Common, TronMainnet } from '@tvmjs/common';

const historical = new Common({ chain: TronMainnet, forkVersion: '4.7.0' });
historical.forkVersion(); // '4.7.0'
historical.isForkVersionPassed('4.7.1'); // false
```

Versions compare numerically per segment (missing trailing segments count as zero, so `'4.8.2'`
equals `'4.8.2.0'`). `Common.isCompatibleWith()` requires matching `forkVersion` across VM and TVM
layers.

## Network proposals

TRON gates some behaviour behind on-chain proposals rather than hardforks. Declare which are active
with `activatedProposals`:

```ts
import { Common, TronMainnet } from '@tvmjs/common';

// TRON presets enable Proposal 65 by default (memory opcode energy alignment).
// Include 65 when supplying custom activatedProposals to preserve default memory pricing.
const common = new Common({
  chain: TronMainnet,
  activatedProposals: [65, 96],
});

common.isActivatedProposal(96); // true
common.activatedProposals(); // [65, 96]
```

| Proposal | Name                                            | Effect in TVMJS                                                                                                                                                                                                                                                                                                             |
| -------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 65       | `ALLOW_HIGHER_LIMIT_FOR_MAX_CPU_TIME_OF_ONE_TX` | Enabled by default in TRON presets; adds 1 Energy to `MLOAD`, `MSTORE`, and `MSTORE8`                                                                                                                                                                                                                                       |
| 89       | `ALLOW_TVM_BLOB`                                | Opt-in (not enabled by default); enables TRON's zero-valued `BLOBHASH` (`0x49`, 3 Energy) and `BLOBBASEFEE` (`0x4a`, 2 Energy) compatibility instructions without enabling Ethereum Blob txs or EIP-4844/7516                                                                                                               |
| 95       | `ALLOW_TVM_PRAGUE`                              | Opt-in (not enabled by default; consumed by `@tvmjs/client`, requires `forkVersion >= '4.8.2'`); installs and maintains `BlockHashHistory` (`410000f90827f1c53a10cb7a02335b175320002935`, 8191 prior block IDs). Standalone `Common`/`TVM`/`VM` does not install it                                                         |
| 96       | `ALLOW_TVM_OSAKA`                               | Enabled by default in `@tvmjs/client` and `createCurrentTronMainnetCommon()` (opt-in on standalone `Common`); directly gates `CLZ` (5 Energy), Osaka `MODEXP` (TIP-7883), `P256VERIFY` (`0x100`, 6900 Energy), and TIP-854 `0x09`/`0x0a` calldata validation in TVM (`VOTEWITNESS` and resource opcodes remain unsupported) |
| 97       | `ALLOW_HARDEN_RESOURCE_CALCULATION`             | Opt-in (not enabled by default; consumed by `@tvmjs/client`, requires `forkVersion >= '4.8.2'`); applies exact `int64` checks to supported wallet resource quotas, usage, recovery windows, and adaptive global Energy math                                                                                                 |
| 99       | `ALLOW_OPTIMIZE_TVM_STORAGE`                    | Opt-in (not enabled by default; requires `forkVersion >= '4.8.2.3'`); explicitly declares full-slot new-state storage compatibility (omitting it still uses full-slot local storage, not Java's legacy P99-off aliases)                                                                                                     |

IDs are validated, de-duplicated and stored ascending. TRON chain presets include Proposal 65 by
default (`@tvmjs/client` and `createCurrentTronMainnetCommon()` enable `[65, 96]` plus `eips: [7939]`).
When overriding `activatedProposals`, remember to include `65` to retain preset memory instruction
pricing. `Common` does **not** mutate EIPs or params from proposal state on its own — it exposes the
flags, and execution consumers apply the corresponding feature gates (for example, `TVM` reads
Proposal 96 directly for `CLZ`, while explicit `eips: [7939]` remains independently available).

## TIPs and explicit EIPs

Execution runs under the fixed `'tron'` hardfork. TVMJS carries a TRON-specific dictionary (`tipsDict`)
alongside `eipsDict`. `Common.setEIPs()` and `paramByEIP()` reference it. Individual TIPs and EIPs can
be enabled explicitly:

```ts
const common = new Common({ chain: TronMainnet, eips: [7939] }); // CLZ opcode
```

For the full EIP and TIP tables, see the
[`@tvmjs/common` README](https://github.com/tronweb3/tvmjs-monorepo/tree/master/packages/common).

## Custom cryptography

The default hashing and signature primitives are JavaScript implementations. A shared `Common` can
carry faster WASM replacements — see the `@tvmjs/common` README section on custom crypto primitives.
