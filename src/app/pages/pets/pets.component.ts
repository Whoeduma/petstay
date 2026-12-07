import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Especie, Pet, Porte } from '../../models/pet';
import { PetService } from '../../services/pet.service';

@Component({
  selector: 'app-pets',
  templateUrl: './pets.component.html',
  styleUrl: './pets.component.scss'
})
export class PetsComponent {
  public tentouSalvar = false;

    public listaEspecies = [
      { label: 'Cão', value: 'CAO' },
      { label: 'Gato', value: 'GATO' }
    ];

    public listaPortes = [
      { label: 'P', value: 'P' },
      { label: 'M', value: 'M' },
      { label: 'G', value: 'G' }
    ];

    public formPet = new FormGroup({
      nome: new FormControl('', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]),
      especie: new FormControl<Especie | null>(null, Validators.required),
      porte: new FormControl<Porte | null>(null),
      dataNascimento: new FormControl('', Validators.required),
      validadeVacina: new FormControl('', Validators.required),
      nomeTutor: new FormControl('', [Validators.required, Validators.minLength(2), Validators.maxLength(60)]),
      telefoneTutor: new FormControl('', [Validators.required, Validators.pattern(/^(\(\d{2}\)|\d{2}) ?\d{4,5}-?\d{4}$/)])
    });

    constructor(
      private petService: PetService,
      private toastr: ToastrService
    ) { }

    campoInvalido(nomeCampo: string): boolean {
      const campo = this.formPet.get(nomeCampo);
      return !!campo && campo.invalid && (campo.touched || this.tentouSalvar);
    }

    atualizarValidacaoPorte(): void {
      const porte = this.formPet.controls.porte;

      if (this.formPet.controls.especie.value === 'CAO') {
        porte.setValidators(Validators.required);
      } else {
        porte.clearValidators();
        porte.setValue(null);
      }

      porte.updateValueAndValidity();
    }

    salvarPet(): void {
      this.tentouSalvar = true;

      if (this.formPet.invalid) {
        this.toastr.error('Verifique os campos marcados.', 'Erro');
        return;
      }

      const valores = this.formPet.getRawValue();
      const novoPet: Pet = {
        id: Date.now(),
        nome: valores.nome!,
        especie: valores.especie!,
        porte: valores.porte,
        dataNascimento: valores.dataNascimento!,
        validadeVacina: valores.validadeVacina!,
        nomeTutor: valores.nomeTutor!,
        telefoneTutor: valores.telefoneTutor!
      };

      const pets = this.petService.listarPets();
      pets.push(novoPet);
      this.petService.salvarPets(pets);

      this.toastr.success(`Pet ${novoPet.nome} cadastrado.`, 'Sucesso');
      this.limparFormulario();
    }

    limparFormulario(): void {
      this.formPet.reset();
      this.tentouSalvar = false;
    }
}
