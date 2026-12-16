# Precompiled Contracts

TRON adds signature and permission precompiles, and overrides the `0x03` hash precompile.

## TRON precompiles

| Address   | Name                | Status       | Description                                                      |
| --------- | ------------------- | ------------ | ---------------------------------------------------------------- |
| `0x09`    | `BatchValidateSign` | Active       | Validate a batch of up to 16 signatures in one call              |
| `0x0a`    | `ValidateMultiSign` | Active       | Validate up to 5 signatures against a multi-signature permission |
| `0x03`    | `RIPEMD-160`        | Active       | TRON-specific double hash: `sha256(sha256(input)[0:20])`         |
| `0x100`   | `P256VERIFY`        | Proposal 96  | secp256r1 signature verification (6900 Energy, 160-byte input)   |
| `0x20003` | `RIPEMD-160`        | Unregistered | TVM-specific variant (source exists, not registered by default)  |

::: warning Unregistered precompile addresses
Source files for `0x20003` (RIPEMD-160) and `0x20009` (BLAKE2F) exist in the codebase but are
**not yet registered** in the precompile table by default. Calling them executes as a standard
account call (loading code from `StateManager`, or returning empty output if no code is deployed)
rather than executing the precompile.
:::

## Input bounds

Both signature precompiles read a caller-supplied ABI-encoded array. TVMJS checks the **signature
count before extraction** and always extracts fixed 65-byte signatures, so a crafted length word
cannot drive an oversized allocation.

## TIP-854 calldata and decoder rules {#tip-854-calldata-rules}

Under TRON Proposal 96 / Osaka, `0x09` and `0x0a` apply `java-tron v4.8.2.3` ABI byte-length shape
validation (without requiring canonical word offsets; integer fields saturate at `int32` max and
byte offsets truncate to words). Invalid input fails and **consumes the complete forwarded energy**.

- A `0x09` decoder error returns a zero word and charges for the calldata shape.
- A `0x0a` decoder error aborts the calling frame (an ancestor frame may catch the failure and
  continue).
- By contrast, passing the **same recovered signer under different signature bytes** to `0x0a`
  triggers a whole-transaction `OUT_OF_TIME` abort from fork `4.7.1`, reverting every frame and
  consuming the full transaction Energy limit.

Proposal 96 is opt-in on standalone `Common` (and enabled by default in `@tvmjs/client`):

```ts
import { Common, TronMainnet } from '@tvmjs/common';

const common = new Common({ chain: TronMainnet, activatedProposals: [65, 96] });
```

Without Proposal 96, pre-TIP-854 behaviour applies. See
[network proposals](/guide/chain-configuration#network-proposals).

## MODEXP and P256VERIFY (Proposal 96)

Proposal 96 also switches `MODEXP` (`0x05`) to TIP-7883 rules and activates `P256VERIFY` (`0x100`):

- **`MODEXP` with Proposal 96**: minimum 500 Energy, maximum 1024 bytes per argument (longer inputs
  fail the call frame), and `modLen` zero bytes returned for a zero modulus.
- **`MODEXP` without Proposal 96**: legacy pricing with no minimum and empty output for a zero
  modulus; from fork `4.8.1.1`, an empty base and modulus with an exponent longer than 1024 bytes
  triggers a whole-transaction `OUT_OF_TIME` abort.
- **`P256VERIFY` (`0x100`)**: charges 6900 Energy, accepts exactly 160 input bytes, returns a
  32-byte `1` for a valid signature, and returns empty output for invalid inputs.

## Removed upstream precompiles

- `KZG_POINT_EVALUATION` (EIP-4844) is removed — not supported by TRON.

## Custom precompiles

TVMJS keeps the upstream custom-precompile API and extends it: precompile addresses accept
`PrefixedHexString`, and `getPrecompile()` is exported alongside additional precompile types. See the
_Custom Precompiles_ section of the
[`@tvmjs/tvm` README](https://github.com/tronweb3/tvmjs-monorepo/tree/master/packages/tvm).
