# i18n Specification

## Purpose

Provides request-scoped locale resolution and UI message catalogs so the application renders translated content without URL locale prefixes.

## Requirements

### Requirement: Supported locales and default locale
The system SHALL support the `es` and `en` locales and SHALL use `es` as the default locale when no user locale preference has been resolved.

#### Scenario: Default locale is used
- **WHEN** the application resolves locale for a request with no resolved user locale preference
- **THEN** the active locale is `es`

#### Scenario: Supported locale is used
- **WHEN** the application resolves locale for a request whose resolved locale preference is `en`
- **THEN** the active locale is `en`

### Requirement: Single locale resolution source
The system SHALL resolve the active locale and UI messages through one server-side i18n request configuration used by the App Router rendering flow.

#### Scenario: UI rendering reads the resolved locale
- **WHEN** a server-rendered page or layout requests the active locale or translations
- **THEN** the locale and messages come from the i18n request configuration

#### Scenario: Future locale source changes stay centralized
- **WHEN** the locale source changes from the fixed default to a user profile preference
- **THEN** only the i18n request configuration needs to change to resolve the locale

### Requirement: Locale without URL prefixes
The system SHALL provide localized UI content without adding locale segments to application URLs.

#### Scenario: Default route has no locale prefix
- **WHEN** a user opens the application root route
- **THEN** the route path does not contain an `es` or `en` segment

### Requirement: Namespaced message catalogs
The system SHALL load UI messages from locale-specific message catalogs organized by namespace and SHALL compose the active locale catalog for translation lookup.

#### Scenario: Existing namespaced key resolves
- **WHEN** a UI component requests an existing translation key from the `common` namespace for the active locale
- **THEN** the system returns the message value defined for that locale

#### Scenario: Locale catalogs stay aligned by namespace
- **WHEN** a supported locale catalog is loaded
- **THEN** it provides the same message namespace structure required by the application

### Requirement: HTML language matches active locale
The system SHALL set the root HTML document language to the active locale.

#### Scenario: Default render exposes Spanish language
- **WHEN** the application renders with the default active locale
- **THEN** the root HTML element declares `es` as its language

### Requirement: Typed locale and message contract
The system SHALL expose a typed locale and message contract for supported locales and composed message namespaces.

#### Scenario: Invalid locale value is rejected by type checking
- **WHEN** application code uses a locale value outside the supported locale contract
- **THEN** TypeScript type checking reports the error

#### Scenario: Unknown message namespace is rejected by type checking
- **WHEN** application code requests a message namespace that is not part of the composed message contract
- **THEN** TypeScript type checking reports the error
