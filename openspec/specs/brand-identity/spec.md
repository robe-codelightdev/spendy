# brand-identity Specification

## Purpose
Provides Spendy's theme-aware brand identity: logo and isotipo components, brand color token, brand presentation on auth and welcome surfaces, and the isotipo-based favicon.

## Requirements

### Requirement: Brand logo and mark are theme-aware

The system SHALL provide inline SVG brand components for the full logo and the `$` isotipo. The logo wordmark SHALL use the semantic foreground color, and the isotipo SHALL use the brand green token rather than a fixed theme-specific fill, so brand artwork adapts when theme tokens change without editing the SVG.

#### Scenario: Wordmark follows the active semantic foreground

- **WHEN** the full logo renders on a light or dark surface
- **THEN** its wordmark uses the active semantic foreground color while the `$` isotipo remains brand green

#### Scenario: Brand green can change per theme

- **WHEN** a theme overrides the brand color token
- **THEN** the isotipo renders with the overridden brand green without modifying artwork paths

### Requirement: Brand color token is separate from primary UI color

The system SHALL define a brand green token with default value `#03ba7b` that is independent of the primary UI color token and uses the same default in light and dark themes unless intentionally overridden.

#### Scenario: Brand token defaults to logo green

- **WHEN** brand styling is applied without a theme override
- **THEN** the isotipo uses `#03ba7b`

#### Scenario: Primary UI token change does not alter the brand mark

- **WHEN** the primary UI color changes for a theme
- **THEN** the brand isotipo continues using the brand green token

### Requirement: Brand components stay presentational and accessible

Brand components SHALL accept caller-provided classes merged deterministically and SHALL NOT own translation lookups. The full logo SHALL require a caller-provided accessible name, while decorative mark usage SHALL be hidden from assistive technology.

#### Scenario: Accessible name is caller-provided

- **WHEN** the full logo renders with a caller-provided brand label
- **THEN** it exposes that label as its accessible name

#### Scenario: Decorative mark is hidden

- **WHEN** the isotipo renders as decorative artwork
- **THEN** it is hidden from assistive technology

#### Scenario: Caller classes extend brand styling

- **WHEN** a caller passes sizing or spacing classes to a brand component
- **THEN** the classes are applied while base brand styling remains intact

### Requirement: Login and welcome surfaces display the full logo

The login and public welcome surfaces SHALL render the full Spendy logo in place of the old inline mark and visible brand-name text, preserving their existing copy, layout intent, accessible names, and behavior.

#### Scenario: Login displays the logo

- **WHEN** the login page renders
- **THEN** it displays the full brand logo with the accessible Spendy name instead of the previous inline `$` mark and visible brand text

#### Scenario: Welcome displays the logo

- **WHEN** the public welcome page renders
- **THEN** it displays the full brand logo with the accessible Spendy name instead of the visible brand-name label

#### Scenario: Existing surface content is unchanged

- **WHEN** the logo replaces the previous brand presentation on login and welcome
- **THEN** login validation, callback feedback, welcome heading, description, and sign-in action remain unchanged

### Requirement: Application favicon uses the isotipo

The application SHALL serve the green `$` isotipo SVG as the browser favicon through the App Router icon convention, without the default framework favicon. Brand SVG assets SHALL be self-contained with no unresolved local references.

#### Scenario: Favicon is the isotipo SVG

- **WHEN** the application renders its document metadata
- **THEN** the browser icon points to the isotipo SVG asset

#### Scenario: Default favicon is not shipped

- **WHEN** the application favicon metadata is resolved
- **THEN** no framework default favicon is served in its place

#### Scenario: Brand SVG assets contain no dangling references

- **WHEN** the isotipo, logo, or favicon SVG assets are validated
- **THEN** every local SVG paint or clip reference resolves within the same file
