/**
 * The instance of the adapter a web component talks to. json-config leaves `_instance` undefined in the rows of
 * tables and accordions, then the instance comes from the address of the admin page.
 *
 * @param setting - the setting "instance" of the component, e.g. "awtrix-ng-admin.0"
 */
export function adapterInstance(setting: string | undefined): string {
    const value = setting ?? '';
    if (/^awtrix-ng-admin\.\d+$/.test(value)) {
        return value;
    }
    const match = /system\.adapter\.(awtrix-ng-admin\.\d+)/.exec(globalThis.location?.href ?? '');
    return match ? match[1] : 'awtrix-ng-admin.0';
}
