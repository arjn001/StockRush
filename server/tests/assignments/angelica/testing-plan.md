# Testing Plan — Angelica Gonzalez

## Framework
Vitest + React Testing Library

## Test File
`tests/assignments/angelica/angelica-components.test.tsx`

## Tests

### Test 1: NotFoundPage renders 404 message
- Component: `NotFoundPage.tsx`
- Tests that the 404 page displays the "Page Not Found" heading text

### Test 2: NotFoundPage renders Back to Dashboard link
- Component: `NotFoundPage.tsx`  
- Tests that the navigation link back to dashboard is present on the 404 page

### Test 3: ConfirmOrderModal does not render when closed
- Component: `ConfirmOrderModal.tsx`
- Tests that the modal is hidden when isOpen is false, verifying the conditional render logic