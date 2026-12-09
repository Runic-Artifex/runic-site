# Host choice and historical footprint assessment

The September 2026 assessment on this page is historical context, not an active
implementation plan. Current host capabilities and platform limits are documented
in [choosing a host and MVVM library](../application/choosing.md),
[host selection](host-selection.md) and the package READMEs.

Runic Artifex Application Views declares Window and View contracts independently from a
presentation host. The template starts from Runic Artifex Desktop and ReactiveUI: Runic Artifex
Desktop is the default, first-class host, with native windows, the embedded
WebView and platform services. CS-WebUI opens a browser window and is supported
on a best-effort basis; it is the smaller runtime, as the measurement below
shows. The same Window declaration and application body run on both, and a
project changes host only through its `Run` call, host package and host
script.

## Historical Linux footprint measurement

The [September 3 Linux measurement](https://github.com/Runic-Artifex/sdk/blob/v0.25.0/tests/fixtures/application/experiments/native-aot-size/results/linux-x64-2026-09-03.md)
reported runtime payloads of **1.79 MiB for CS-WebUI** and **8.25 MiB for Desktop**,
with the installed browser excluded from both. A separate slim ASP.NET Core
Minimal API diagnostic was **7.46 MiB**. These are historical measurements for
one RID and one source configuration, not fresh results or a guaranteed minimum
size. The diagnostic is a different program, so subtraction is only an
attribution hint. Desktop then served its pages with ASP.NET Core Kestrel;
since SDK `0.15.0`, new Desktop projects use the native server, which needs no
ASP.NET Core (see [the native server](size-and-tuning.md#the-native-server)).

The comparison enabled NativeAOT, full trimming, size optimization, invariant
globalization and stripped symbols. The old result also found 1.23 MiB of XML
documentation and other-RID WebView2 loaders in the complete Desktop publish
directory. Those files were already excluded from the 8.25 MiB runtime number;
cleaning the distribution can reduce download/disk size without reducing that
executable measurement.

For current size methodology and results, use
[size reporting and tuning](size-and-tuning.md) and the linked historical
measurement fixture.
