# @bradsearch/brad-verkter-autocomplete

BradSearch autocomplete component for Verkter storefronts. Framework-agnostic React component that wraps the BradSearch autocomplete web component.

## Installation

```bash
npm install @bradsearch/brad-verkter-autocomplete
```

## Quick Start

```jsx
import { BradSearchAutocomplete } from '@bradsearch/brad-verkter-autocomplete';

function SearchBar() {
  return (
    <BradSearchAutocomplete
      publicKey="your-api-key"
      showTaxes={true}
      storeCode="lt_store"
      categoryFilterCodes={['f71a39ed758a2aba322bd3a9212e01', 'b6f2c76b997fff72c8a41e1531e5ab']}
    />
  );
}
```

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `publicKey` | `string` | Yes | - | BradSearch API token |
| `showTaxes` | `boolean` | Yes | - | Whether to display prices with taxes |
| `storeCode` | `string` | Yes | - | Store code for locale resolution (e.g. `lt_store`) |
| `apiUrl` | `string` | No | `https://api.bradsearch.com/api/v2/query` | BradSearch API endpoint URL |
| `categoryFilterCodes` | `string[]` | No | `DEFAULT_CATEGORY_FILTER_CODES` | Category facet keys from the autocomplete response. A category click goes to the results page filtered by the matching code |
| `scriptUrl` | `string` | No | `DEFAULT_SCRIPT_URL` (pinned widget version) | BradSearch autocomplete script URL |
| `searchInputSelector` | `string` | No | `input[name="search_query"]` | CSS selector for the search input |
| `redirectUrl` | `string` | No | `/search.html?query=bradsearch-placeholder` | Search results page URL template |
| `onSearchResultClick` | `function` | No | Built-in handler | Custom handler for search result clicks |
| `adminConfig` | `object` | No | `null` | Parsed Magento admin "Configuration JSON". Wins over the props above and package defaults |

## Magento admin configuration

Most settings live in Magento admin, per store view: Stores > Configuration > BradSearch > Autocomplete Settings > Configuration JSON. The PWA reads it from `storeConfig.bradsearch_autocomplete_config` and passes it as `adminConfig`. No package release is needed to change them.

- Replaced when set: `scriptUrl`, `apiConfig.url`, `searchInputSelector`, `redirectUrl`, `categoryFilterCodes`.
- Deep-merged over package defaults: `options`, `apiConfig`, `translations`, `styles`. Only list the keys you change.
- `overrideStyles` replaces the default CSS string.
- `categoryFilterCodes`: the autocomplete API returns category facets under these keys (next to `categoryDefault`). Without a matching code, a category click does nothing. The package default holds the two codes all current store views use.
- New widget settings inside `options`, `apiConfig`, `translations` or `styles` work without a package release. A new top-level widget attribute needs a package change.

The package default widget is v6.8.0 (`DEFAULT_SCRIPT_URL`). Store views without `scriptUrl` in admin JSON switch to it when the PWA updates the package. Before that, add the v6.3.1+ selectors to their own `overrideStyles` (admin JSON wins over the package CSS). As written inside the JSON string:

```
.truncate.text-responsiveGlobalSize.group-hover\\:text-cardText { font-size: 16px !important; overflow: visible !important; white-space: normal !important; text-overflow: clip !important; } .ml-auto.text-sm.text-gray-400 { font-size: 14px !important; }
```

The widget has built-in Lithuanian and Latvian texts for its new notices, but no Russian. Add `slowSearchTitle`, `slowSearchText`, `noExactMatchesTitle`, `noExactMatchesText` and `emptyStateTitle` to `translations` for Russian store views.

Pin the widget version per store view with `scriptUrl`. Avoid `latest`: it changes on every widget release and browsers cache it for 7 days.

```json
{"scriptUrl": "https://cdn.js.bradsearch.com/bradsearch-scripts/v6.8.0/bradautocomplete.umd.js"}
```

## Magento PWA Studio Integration

```jsx
// 1. In venia-ui/lib/components/SearchBar create new file, e.g bradSearchAutocomplete.js

import React, { useMemo } from 'react';
import { shape, string } from 'prop-types';
import { useAppContext } from '@magento/peregrine/lib/context/app';
import { BradSearchAutocomplete as BradSearchAutocompleteBase } from '@bradsearch/brad-verkter-autocomplete';

const BradSearchAutocomplete = ({ storeConfig }) => {
    const [{ pricesWithTax }] = useAppContext();

    const {
        bradsearch_autocomplete_public_key: publicKey,
        bradsearch_autocomplete_config: configJson,
        store_code: storeCode
    } = storeConfig || {};

    const adminConfig = useMemo(() => {
        if (!configJson) return null;
        try {
            return JSON.parse(configJson);
        } catch (e) {
            return null;
        }
    }, [configJson]);

    if (!publicKey) return null;

    return (
        <BradSearchAutocompleteBase
            publicKey={publicKey}
            showTaxes={pricesWithTax}
            storeCode={storeCode}
            adminConfig={adminConfig}
        />
    );
};

BradSearchAutocomplete.propTypes = {
    storeConfig: shape({
        bradsearch_autocomplete_public_key: string,
        bradsearch_autocomplete_config: string,
        store_code: string
    })
};

export default BradSearchAutocomplete;

// 2. In venia-ui/lib/components/SearchBar/searchBar.js  - here check if bradsearch is enabled and display the component. Also, override form submit

import { Form } from 'informed';
import { bool, shape, string } from 'prop-types';
import React from 'react';
import { useIntl } from 'react-intl';
import { useSearchBar } from '@magento/peregrine/lib/talons/SearchBar';
import { useAppContext } from '@magento/peregrine/lib/context/app';
import { useStyle } from '../../classify';
import Autocomplete from './autocomplete';
import BradSearchAutocomplete from './bradSearchAutocomplete';
import SearchField from './searchField';
import defaultClasses from './searchBar.module.css';

const SearchBar = React.forwardRef((props, ref) => {
    const { isOpen } = props;
    const talonProps = useSearchBar();
    const {
        containerRef,
        setSearchTerm,
        handleChange,
        handleFocus,
        handleSubmit,
        initialValues,
        isAutoCompleteOpen,
        setIsAutoCompleteOpen,
        valid,
        setSearchTermLoading,
        searchTermLoading
    } = talonProps;

    // Get storeConfig for BradSearch configuration
    const [{ storeConfig }] = useAppContext();

    const bradSearchEnabled = storeConfig?.bradsearch_autocomplete_enabled === '1' || storeConfig?.bradsearch_autocomplete_enabled === true;

    // No-op submit handler for BradSearch - form submission is handled by Brad's web component
    const bradSearchSubmit = () => {}

    const classes = useStyle(defaultClasses, props.classes);
    const { formatMessage } = useIntl();

    const placeholder = formatMessage({
        id: 'search.placeholder',
        defaultMessage: 'Search among over 70 000 tools'
    });

    return (
        <div className={classes.root} data-cy="SearchBar-root" ref={ref}>
            <div ref={containerRef} className={classes.container}>
                <Form
                    autoComplete="off"
                    className={classes.form}
                    initialValues={initialValues}
                    onSubmit={bradSearchEnabled ? bradSearchSubmit : handleSubmit}
                >
                    {bradSearchEnabled ? (
                        <BradSearchAutocomplete storeConfig={storeConfig} />
                    ) : (
                        <div className={classes.autocomplete}>
                            <Autocomplete
                                setVisible={setIsAutoCompleteOpen}
                                valid={valid}
                                visible={isAutoCompleteOpen}
                                setSearchTerm={setSearchTerm}
                                setSearchTermLoading={setSearchTermLoading}
                            />
                        </div>
                    )}
                    <div className={classes.search}>
                        <SearchField
                            placeholder={placeholder}
                            isSearchOpen={isOpen}
                            onChange={handleChange}
                            onFocus={handleFocus}
                            searchTermLoading={bradSearchEnabled ? false : searchTermLoading}
                        />
                    </div>
                </Form>
            </div>
        </div>
    );
});

export default SearchBar;

SearchBar.propTypes = {
    classes: shape({
        autocomplete: string,
        container: string,
        form: string,
        root: string,
        root_open: string,
        search: string
    }),
    isOpen: bool
};


// 3. packages/peregrine/lib/talons/Header/storeSwitcher.gql.js - add configs

bradsearch_autocomplete_enabled
bradsearch_autocomplete_public_key
bradsearch_autocomplete_config

// 4. packages/peregrine/lib/store/reducers/app.js - add default values (for local development can keep it disabled)

bradsearch_autocomplete_enabled: true
bradsearch_autocomplete_public_key: ''
bradsearch_autocomplete_config: ''

```

## Adding New Locales

Edit `src/config/locales.js` to add store code mappings:

```js
const LOCALE_MAP = {
  lt_store: { locale: 'lt-LT', translations: { ... } },
  lv_store: { locale: 'lv-LV', translations: { ... } },
  ee_store: { locale: 'et-EE', translations: { ... } },
};
```

## Customization

Change settings in the Magento admin Configuration JSON (see above). The package exports `styles` and `overrideStyles` for reference.

## Exports

- `BradSearchAutocomplete` - Main React component
- `LOCALE_MAP` - Locale/translation mappings
- `styles` - Default style configuration
- `overrideStyles` - Default CSS overrides
- `buildApiConfig` - API config builder function
- `DEFAULT_SCRIPT_URL` - Default script CDN URL
- `DEFAULT_API_URL` - Default API endpoint URL
- `DEFAULT_CATEGORY_FILTER_CODES` - Default category filter codes
