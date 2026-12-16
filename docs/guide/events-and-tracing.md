# Events and Tracing

The TVM and VM both expose an event emitter. Events are the supported way to observe execution —
stepping, profiling and instrumentation all build on them.

## Stepping through execution

```ts
import { createTVM } from '@tvmjs/tvm';

const tvm = await createTVM();

tvm.events.on('step', (data) => {
  console.log(`${data.pc}\t${data.opcode.name}\tstack: ${data.stack}`);
});
```

::: warning `data.stack` is live
The stack handed to a `step` listener is a reference to the interpreter's internal stack, not a
copy. Read it; do not hold on to it or mutate it.
:::

## Listener semantics

TVMJS preserves standard `EventEmitter` behaviour even though hook callbacks are awaited:

- registration **order** is preserved,
- `once()` listeners fire exactly once,
- custom listener context (`this`) is preserved,
- a listener that **throws** does not corrupt the emitter.

A hook that throws is treated as an execution failure: `runCall()` reverts the caller nonce and
balance, created accounts, the journal, transient storage and block-level access-list checkpoints.
This is deliberate — an instrumentation bug should not leave half-applied state behind.

## VM-level events

`@tvmjs/vm` emits block and transaction events with the same guarantees. See the
[`@tvmjs/vm` README](https://github.com/tronweb3/tvmjs-monorepo/tree/master/packages/vm) for the
event list and for the difference between asynchronous and synchronous handlers.

## Profiling

The TVM ships a profiler that reports per-opcode timings. Profiler timers stay balanced for
top-level prebuilt messages, and a partial profiling session is cancelled if execution throws. See
the _Profiling the TVM_ section of the
[`@tvmjs/tvm` README](https://github.com/tronweb3/tvmjs-monorepo/tree/master/packages/tvm).

## Transaction diagnostics (`@tvmjs/client`)

When running a local node via `@tvmjs/client`, `debug_traceTransaction` supports a lightweight
`diagnostic` tracer (`schemaVersion: '1.0.0'`) in addition to the default `structLogger`:

```sh
curl http://127.0.0.1:9090/tre \
  --header 'content-type: application/json' \
  --data '{"jsonrpc":"2.0","id":1,"method":"debug_traceTransaction","params":["0x<txid>",{"tracer":"diagnostic","tracerConfig":{"includeCalls":true}}]}'
```

The diagnostic tracer replays the transaction in isolation without collecting per-step `structLogs`
snapshots and returns structured JSON covering:

- **`status` and `code`**: `status` is `'SUCCESS' | 'FAILED'`, while `code` reports the detailed
  outcome (`'SUCCESS'`, `'REVERT'`, `'OUT_OF_ENERGY'`, `'OUT_OF_TIME'`, and VM exceptions), alongside
  `failed` and `hasInternalFailure`.
- **`energy` and `metrics`**: Energy breakdown (`limit`, `used`, `remaining`, `execution`, `memory`,
  `precompile`, `refund`, optional step `deficit`, receipt `billing`) and execution counts (`steps`,
  `maxDepth`, `peakMemoryBytes`, storage/transient reads and writes, calls, creations, logs).
- **`failure`, `internalFailures` and `calls`**: decoded `Error(string)`, `Panic(uint256)`, and
  custom 4-byte selectors with failing opcode locations and call frame hierarchy (`includeCalls`,
  `maxCallFrames`, `maxReturnDataBytes` via `tracerConfig`).

Each node serializes trace replays (1 active, up to 32 waiting in a shared FIFO queue), enforces a
per-trace allocation budget (`runtime.maxTraceBytes`, default `32 MiB`, minimum `64 KiB`), and
supports cancellable `timeout` values (default `5s`, maximum `24h`). Direct API and provider callers
can import `TraceError` from `@tvmjs/client` and inspect `error.reason` (`TIMEOUT`, `BUDGET`,
`QUEUE_FULL`, `UNAVAILABLE`, `REPLAY`).
