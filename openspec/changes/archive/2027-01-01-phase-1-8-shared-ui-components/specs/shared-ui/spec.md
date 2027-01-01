# shared-ui Specification

## Purpose

Provides reusable presentational UI primitives with consistent Spendy styling, accessible defaults, and caller overrides so repeated interface patterns are defined once and shared across feature surfaces.

## ADDED Requirements

### Requirement: Shared button provides standardized style presets

The shared UI layer SHALL provide a button primitive with base layout, typography, focus-visible ring, disabled appearance, and transition styles, plus `primary`, `secondary`, and `active` visual presets. It SHALL support small and medium sizes and an optional full-width layout.

#### Scenario: Primary preset renders the main action style
- **WHEN** a primary button is rendered
- **THEN** it uses the primary action colors and base focus, transition, and disabled styles

#### Scenario: Secondary preset renders the outlined action style
- **WHEN** a secondary button is rendered
- **THEN** it uses the surface-container background with an outline border style

#### Scenario: Active preset renders the selected-state style
- **WHEN** an active-preset button is rendered
- **THEN** it uses the tinted primary-container surface, primary text, and primary border styling intended for selected navigation or filter controls

#### Scenario: Size and width options apply predictably
- **WHEN** a button is rendered with a size option or full-width option
- **THEN** the corresponding spacing or width styling is applied while base styles remain intact

### Requirement: Shared button preserves semantic rendering

The shared button SHALL render a native button by default and forward native button attributes and content. When a navigation target is supplied, it SHALL render a link with the same visual presets, forwarding native anchor attributes and accessible names.

#### Scenario: Native button forwards attributes
- **WHEN** a shared button is used with a submit type, disabled state, or event handler
- **THEN** it renders a native button element with those attributes and behavior preserved

#### Scenario: Navigation target renders a link
- **WHEN** the shared button receives an internal or external navigation target
- **THEN** it renders a link with the same preset styling and forwards link attributes such as accessible labels and current-state attributes

#### Scenario: Caller controls selected semantics
- **WHEN** an active-preset navigation link is rendered
- **THEN** the caller remains responsible for setting the relevant current or pressed accessibility attribute

### Requirement: Shared button allows caller style overrides

The shared button SHALL accept caller-supplied class names and merge them after preset and size classes so conflicting Tailwind utilities are replaced by caller overrides while non-conflicting classes are preserved.

#### Scenario: Override conflicting utility
- **WHEN** a caller passes a class that conflicts with a preset utility such as background color
- **THEN** the caller class wins and the conflicting preset class is removed

#### Scenario: Extension without conflict is preserved
- **WHEN** a caller passes classes that do not conflict with preset styles
- **THEN** both the preset base styles and the caller classes are present

### Requirement: Shared card and text link standardize repeated surface and link styles

The shared UI layer SHALL provide a card primitive for elevated surface containers and a text link primitive with primary and muted tones. Both SHALL forward native attributes and accept caller class overrides using the same deterministic merge behavior as the button.

#### Scenario: Card renders the standard surface frame
- **WHEN** a card is rendered
- **THEN** it applies the surface-container background, hairline outline border, and standard card radius and padding, with caller classes able to override them

#### Scenario: Text link renders tone-specific styles
- **WHEN** a text link is rendered in primary or muted tone
- **THEN** it applies the matching text and hover colors with a visible focus ring

#### Scenario: Link content supports icons and accessible labels
- **WHEN** a text link wraps an icon and translated label
- **THEN** it renders them in order and forwards caller accessibility attributes

### Requirement: Shared UI primitives stay presentational and translation-agnostic

Shared UI primitives SHALL render only caller-provided content and labels and SHALL NOT own feature-specific copy or translation lookups. Authentication card and header composites SHALL compose the primitives while preserving semantic section labeling, heading hierarchy, and decorative icon hiding.

#### Scenario: Feature supplies translated content
- **WHEN** a feature renders a button, link, card, or auth header
- **THEN** all user-facing text comes from the caller without the primitive resolving feature translations

#### Scenario: Auth header preserves structure and accessibility
- **WHEN** auth recovery or reset-password surfaces render their header composite
- **THEN** the decorative icon is hidden from assistive technology and the title and description render as semantic heading and supporting text

### Requirement: Auth surfaces adopt the shared UI primitives

The login, password recovery, reset-password, logout, and public welcome surfaces SHALL compose the shared UI primitives instead of duplicating preset button, card, and inline-link class strings, preserving their existing behavior, accessible names, copy, and visual appearance.

#### Scenario: Auth actions use shared presets
- **WHEN** auth forms and pages render primary actions, secondary actions, or button-styled links
- **THEN** they use the shared button primitive with the appropriate preset

#### Scenario: Auth cards and inline links use shared primitives
- **WHEN** auth pages render their card surfaces or inline navigation links
- **THEN** they use the shared card and text link primitives or auth composites built on them

#### Scenario: Existing auth behavior is unchanged
- **WHEN** the auth surfaces are refactored to use shared primitives
- **THEN** validation, pending-state labels, disabled behavior, navigation targets, redirects, and error feedback remain unchanged
