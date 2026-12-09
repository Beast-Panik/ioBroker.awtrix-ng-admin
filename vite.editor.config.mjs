// Build of the web components: each one is an ES module with lit and the base class, loaded by json-config.
// `vite build --mode <name>` builds src-editor/<name>.ts to admin/webcomponents/<name>.js (default: the layout editor).
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
    const name = mode && mode !== 'production' ? mode : 'awtrix-layout-editor';
    return {
        publicDir: false,
        logLevel: 'warn',
        build: {
            outDir: 'admin/webcomponents',
            emptyOutDir: false,
            target: 'es2022',
            minify: 'oxc',
            sourcemap: false,
            reportCompressedSize: false,
            // whitespace too: the module is loaded as it is, nobody bundles it again
            rolldownOptions: { output: { minify: true, comments: false } },
            lib: {
                entry: `src-editor/${name}.ts`,
                formats: ['es'],
                fileName: () => `${name}.js`,
            },
        },
    };
});
