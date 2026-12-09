import {format} from 'date-fns';
import {join} from 'path';

describe('ajf-widget-export', () => {
  beforeEach(() => cy.visit('/mat-report'));

  const openMenu = () => cy.get('ajf-widget-export .ajf-export-btn[aria-haspopup="menu"]').click();

  it('should open the export menu of an exportable widget', () => {
    cy.get('ajf-widget-export').should('exist');
    cy.get('.ajf-export-menu').should('not.exist');
    openMenu();
    cy.get('.ajf-export-menu').should('be.visible');
    cy.get('ajf-widget-export .ajf-export-btn[aria-haspopup="menu"]').should(
      'have.attr',
      'aria-expanded',
      'true',
    );
  });

  it('should close the export menu on escape', () => {
    openMenu();
    cy.get('.ajf-export-menu').should('be.visible');
    cy.get('.ajf-export-item').first().type('{esc}');
    cy.get('.ajf-export-menu').should('not.exist');
  });

  it('should download widget data in csv', () => {
    openMenu();
    cy.get('.ajf-export-item:contains("CSV")').click();
    const downloadsFolder = Cypress.config('downloadsFolder');
    const fileName = `Chart ${format(new Date(), `yyyy-MM-dd`)}.csv`;
    cy.readFile(join(downloadsFolder, fileName));
  });

  it('should download widget data in xlsx', () => {
    openMenu();
    cy.get('.ajf-export-item:contains("XLSX")').click();
    const downloadsFolder = Cypress.config('downloadsFolder');
    const fileName = `Chart ${format(new Date(), `yyyy-MM-dd`)}.xlsx`;
    cy.readFile(join(downloadsFolder, fileName));
  });
});
