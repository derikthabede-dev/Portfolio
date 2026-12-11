/* ==========================================================================
   NODE EDITOR — one editor for three jobs:
     • nodeId set              → edit that node
     • nodeId null + parentId  → add a new sub-node under parentId
     • nodeId = centre node    → "Profile & links" (node text + your details, links, CV)
   ========================================================================== */
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ApiClient, describeError } from '../../core/api-client';
import { downscaleImage } from '../../core/files';
import { NodeInput } from '../../core/models';
import { PortfolioStore } from '../../core/portfolio-store';
import { ToastService } from '../../core/toast';
import { Modal } from '../../shared/modal';

/** Empty, or a full http(s) link. */
function optionalUrl(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? null : { url: true };
  } catch {
    return { url: true };
  }
}

const MAX_CV_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-node-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Modal, ReactiveFormsModule],
  templateUrl: './node-editor.html'
})
export class NodeEditor implements OnInit {
  readonly nodeId = input<string | null>(null);
  readonly parentId = input<string | null>(null);
  readonly closed = output<void>();
  /** Emits the id of a newly created node so the page can fly to it. */
  readonly created = output<string>();

  private readonly store = inject(PortfolioStore);
  private readonly api = inject(ApiClient);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly node = computed(() => this.store.node(this.nodeId()));
  protected readonly isNew = computed(() => this.nodeId() === null);
  protected readonly isProfile = computed(() => this.node()?.parentId === null);
  protected readonly parentTitle = computed(() => this.store.node(this.parentId())?.title ?? '');
  protected readonly heading = computed(() =>
    this.isNew() ? `Add sub-node to “${this.parentTitle()}”`
      : this.isProfile() ? 'Edit profile & links'
        : `Edit “${this.node()?.title ?? ''}”`);

  protected readonly saving = signal(false);
  protected readonly uploading = signal<'image' | 'cv' | null>(null);
  protected readonly submitted = signal(false);
  protected readonly mediaUrl = signal<string | null>(null);
  protected readonly cvUrl = signal<string | null>(null);
  protected readonly cvFileName = signal<string | null>(null);

  protected readonly form = this.fb.group({
    title: ['', [Validators.maxLength(60)]],
    subtitle: ['', Validators.maxLength(80)],
    body: ['', Validators.maxLength(4000)],
    tags: [''],
    linkUrl: ['', optionalUrl],
    isPublished: [true],
    // Only used for the centre node; disabled (and so ignored) everywhere else.
    profile: this.fb.group({
      firstName: ['', [Validators.required, Validators.maxLength(50)]],
      surname: ['', [Validators.required, Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      githubUrl: ['', optionalUrl],
      linkedinUrl: ['', optionalUrl]
    })
  });

  protected get profileControls() {
    return this.form.controls.profile.controls;
  }

  ngOnInit(): void {
    const node = this.node();
    if (node) {
      this.form.patchValue({
        title: node.title, subtitle: node.subtitle, body: node.body, tags: node.tags.join(', '),
        linkUrl: node.linkUrl ?? '', isPublished: node.isPublished
      });
      this.mediaUrl.set(node.mediaUrl);
    }

    const profile = this.store.profile();
    if (this.isProfile() && profile) {
      this.form.controls.profile.setValue({
        firstName: profile.firstName, surname: profile.surname, email: profile.email,
        githubUrl: profile.githubUrl ?? '', linkedinUrl: profile.linkedinUrl ?? ''
      });
      this.cvUrl.set(profile.cvUrl);
      this.cvFileName.set(profile.cvFileName);
    } else {
      this.form.controls.profile.disable();
      this.form.controls.title.addValidators(Validators.required);
      this.form.controls.title.updateValueAndValidity();
    }
  }

  protected invalid(control: AbstractControl): boolean {
    return control.invalid && (control.touched || this.submitted());
  }

  /* ---------- uploads ---------- */

  protected async onPictureSelected(event: Event): Promise<void> {
    const file = this.takeFile(event);
    if (!file) return;
    this.uploading.set('image');
    try {
      const image = await downscaleImage(file);
      const upload = await this.api.uploadMedia('image', image, file.name.replace(/\.\w+$/, '') + '.jpg');
      this.mediaUrl.set(upload.url);
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    } finally {
      this.uploading.set(null);
    }
  }

  protected async onCvSelected(event: Event): Promise<void> {
    const file = this.takeFile(event);
    if (!file) return;
    if (file.size > MAX_CV_BYTES) {
      this.toast.show('The CV must be smaller than 5 MB.', 'error');
      return;
    }
    this.uploading.set('cv');
    try {
      const upload = await this.api.uploadMedia('cv', file, file.name);
      this.cvUrl.set(upload.url);
      this.cvFileName.set(upload.fileName);
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    } finally {
      this.uploading.set(null);
    }
  }

  protected removeCv(): void {
    this.cvUrl.set(null);
    this.cvFileName.set(null);
  }

  private takeFile(event: Event): File | null {
    const inputElement = event.target as HTMLInputElement;
    const file = inputElement.files?.[0] ?? null;
    inputElement.value = ''; // allows picking the same file again
    return file;
  }

  /* ---------- save ---------- */

  protected async save(): Promise<void> {
    this.submitted.set(true);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    try {
      const value = this.form.getRawValue();
      const nodeInput: NodeInput = {
        title: value.title.trim(),
        subtitle: value.subtitle.trim(),
        body: value.body.trim(),
        tags: value.tags.split(',').map(t => t.trim()).filter(Boolean),
        mediaUrl: this.mediaUrl(),
        linkUrl: value.linkUrl.trim() || null,
        isPublished: value.isPublished
      };

      if (this.isNew()) {
        const id = await this.store.createNode(this.parentId()!, nodeInput);
        this.toast.show(`Added “${nodeInput.title}” under ${this.parentTitle()}`);
        this.created.emit(id);
      } else if (this.isProfile()) {
        const p = value.profile;
        const fullName = `${p.firstName.trim()} ${p.surname.trim()}`;
        await this.store.updateProfile(this.nodeId()!, { ...nodeInput, title: fullName, isPublished: true }, {
          firstName: p.firstName.trim(),
          surname: p.surname.trim(),
          email: p.email.trim(),
          githubUrl: p.githubUrl.trim() || null,
          linkedinUrl: p.linkedinUrl.trim() || null,
          cvUrl: this.cvUrl(),
          cvFileName: this.cvFileName()
        });
        this.toast.show('Profile saved');
      } else {
        await this.store.updateNode(this.nodeId()!, nodeInput);
        this.toast.show('Saved');
      }
      this.closed.emit();
    } catch (error) {
      this.toast.show(describeError(error), 'error');
    } finally {
      this.saving.set(false);
    }
  }
}