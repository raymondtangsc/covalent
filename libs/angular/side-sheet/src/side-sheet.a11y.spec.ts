import { Component, TemplateRef, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { CovalentSideSheet } from './side-sheet';
import { CovalentSideSheetModule } from './side-sheet.module';

@Component({
  template: `
    <ng-template #titled>
      <h2 td-side-sheet-title>Transfer details</h2>
      Body
    </ng-template>
    <ng-template #untitled>Body</ng-template>
  `,
})
class TestHostComponent {
  @ViewChild('titled') titled!: TemplateRef<unknown>;
  @ViewChild('untitled') untitled!: TemplateRef<unknown>;
}

describe('side sheet accessible name', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let sideSheet: CovalentSideSheet;

  const container = (): HTMLElement =>
    document.querySelector('td-side-sheet-container') as HTMLElement;

  beforeEach(waitForAsync(async () => {
    await TestBed.configureTestingModule({
      imports: [CovalentSideSheetModule, NoopAnimationsModule],
      declarations: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    sideSheet = TestBed.inject(CovalentSideSheet);
  }));

  afterEach(() => {
    sideSheet.closeAll();
    fixture.detectChanges();
  });

  it('labels the container with the id of the side sheet title', async () => {
    sideSheet.open(fixture.componentInstance.titled);
    fixture.detectChanges();
    // The title directive registers itself in a microtask, mirroring `MatDialogTitle`.
    await Promise.resolve();
    fixture.detectChanges();

    const title = document.querySelector('.td-side-sheet-title') as HTMLElement;

    expect(title.id).toBeTruthy();
    expect(container().getAttribute('aria-labelledby')).toBe(title.id);
  });

  it('falls back to the configured ariaLabelledBy when there is no title', () => {
    sideSheet.open(fixture.componentInstance.untitled, {
      ariaLabelledBy: 'external-label',
    });
    fixture.detectChanges();

    expect(container().getAttribute('aria-labelledby')).toBe('external-label');
  });

  it('prefers ariaLabel over aria-labelledby', async () => {
    sideSheet.open(fixture.componentInstance.titled, {
      ariaLabel: 'Transfer details',
    });
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();

    expect(container().getAttribute('aria-label')).toBe('Transfer details');
    expect(container().getAttribute('aria-labelledby')).toBeNull();
  });
});
