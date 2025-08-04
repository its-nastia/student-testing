
// -- Custom command to visit a URL with optional wait and verification --
Cypress.Commands.add("visitPage", (url, options = {}) => {
  const defaultOptions = {
    timeout: 30000,
    waitForLoad: true,
    ...options
  }
  
  cy.visit(url, defaultOptions)
  
  if (defaultOptions.waitForLoad) {
    cy.url().should('include', url.split('://')[1] || url)
    cy.get('body').should('be.visible')
  }
})

// -- Custom command to visit with authentication --
Cypress.Commands.add("visitWithAuth", (url, credentials) => {
  cy.visit(url, {
    auth: credentials
  })
})

// -- This is a parent command --
Cypress.Commands.add("login", (email, password) => {
  cy.get('[data-cy="email"]').type(email)
  cy.get('[data-cy="password"]').type(password)
  cy.get('[data-cy="submit"]').click()
})

// -- This is a child command --
Cypress.Commands.add("drag", { prevSubject: 'element'}, (subject, options) => {
  // Implementation for drag functionality
  return cy.wrap(subject).trigger('mousedown', { which: 1 })
    .trigger('mousemove', options)
    .trigger('mouseup')
})

// -- This is a dual command --
Cypress.Commands.add("dismiss", { prevSubject: 'optional'}, (subject, options) => {
  if (subject) {
    cy.wrap(subject).click()
  } else {
    cy.get('[data-cy="dismiss"]').click()
  }
})

// -- Enhanced visit command with logging --
Cypress.Commands.overwrite("visit", (originalFn, url, options) => {
  cy.log(`Visiting: ${url}`)
  return originalFn(url, options).then(() => {
    cy.log(`Successfully loaded: ${url}`)
  })
})
