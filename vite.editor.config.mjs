// Build of the layout editor: one ES module with lit and the base class, loaded by json-config
import { defineConfig } from 'vite';

export default defineConfig({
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
            entry: 'src-editor/awtrix-layout-editor.ts',
            formats: ['es'],
            fileName: () => 'awtrix-layout-editor.js',
        },
    },
});
