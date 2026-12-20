# meSpeak.js 2.0.7

The [upstream archive](https://www.masswerk.at/mespeak/mespeak.zip?v=2.0.7)
by Norbert Landsteiner provides the unmodified speech worker and its German
and US English dictionaries. See [the project](https://www.masswerk.at/mespeak/),
[speak.js source](https://github.com/kripken/speak.js),
[eSpeak source](https://espeak.sourceforge.net/download.html) and the included
[GPL v3 license](License.txt).

The game sends text to the worker only when a permitted browser reading cannot
start. It receives a local WAV and uses the existing foreground audio path.
The upstream player and other languages are omitted.

SHA-256 of the distribution and extracted files

```
0f64d9659cff8551d16473b65fae6e02439292c249e0c2c76f602b16838e5156  mespeak.zip
0945233a22ccbbcab2fd70607cb03605002eef16c00cce1c1c9617d46bbe0189  mespeak-core.js
beb04d05db4479e65f34d79fd10bd5c36cf9da142a2626e67746b6c646f582da  License.txt
dfce8164acc76d5eba824fb1ab7cfbde680ada8c008e5266e24fdd939f5f632c  voices/de.json
757de5de43981ac734c51ee350632049a65c6a04b9ed1a630b9916cf88440721  voices/en/en-us.json
```
