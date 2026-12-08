import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { Pet } from '../../models/pet';
import { Reserva, StatusReserva } from '../../models/reserva';
import { PetService } from '../../services/pet.service';
import { ReservaService } from '../../services/reserva.service';
import { descreverEspecie } from '../../utils/descrever-especie';
import { periodoReservaValidator } from '../../utils/periodo-reserva.validator';
import { textoParaData } from '../../utils/texto-para-data';

@Component({
  selector: 'app-reservas',
  templateUrl: './reservas.component.html',
  styleUrl: './reservas.component.scss'
})
export class ReservasComponent implements OnInit {
  public readonly valorBanho = 40;
  private readonly valorDiariaGato = 50;
  private readonly valorDiariaCaoP = 60;
  private readonly valorDiariaCaoM = 80;
  private readonly valorDiariaCaoG = 100;
  private readonly diariasParaDesconto = 7;
  private readonly percentualDesconto = 0.1;
  private readonly maximoDiarias = 30;
  private readonly horaEntrada = 12;
  private readonly horasMinimasSemMulta = 48;

  public listaPets: Pet[] = [];
  public listaReservas: Reserva[] = [];
  public opcoesPet: { label: string; value: number }[] = [];
  public filtroStatus: StatusReserva | null = null;
  public reservaEmEdicao: Reserva | null = null;
  public idReservaConfirmandoCancelamento: number | null = null;
  public tentouSalvar = false;

  public opcoesFiltro: { label: string; value: StatusReserva | null }[] = [
    { label: 'Todas', value: null },
    { label: 'Agendadas', value: 'AGENDADA' },
    { label: 'Canceladas', value: 'CANCELADA' }
  ];

  public formReserva = new FormGroup({
    idPet: new FormControl<number | null>(null, Validators.required),
    dataEntrada: new FormControl<Date | null>(null, Validators.required),
    dataSaida: new FormControl<Date | null>(null, Validators.required),
    incluiBanho: new FormControl(false)
  }, { validators: periodoReservaValidator });

  constructor(
    private petService: PetService,
    private reservaService: ReservaService,
    private toastr: ToastrService,
    private datePipe: DatePipe,
    private currencyPipe: CurrencyPipe
  ) { }

  ngOnInit(): void {
    this.carregarPets();
    this.carregarReservas();
  }

  carregarPets(): void {
    this.listaPets = this.petService.listarPets();
    this.opcoesPet = this.listaPets.map((pet) => ({
      label: `${pet.nome} (${descreverEspecie(pet)}, vacina até ${this.formatarData(pet.validadeVacina)})`,
      value: pet.id
    }));
  }

  carregarReservas(): void {
    const reservas = this.reservaService.listarReservas();

    if (this.filtroStatus) {
      this.listaReservas = reservas.filter((reserva) => reserva.status === this.filtroStatus);
    } else {
      this.listaReservas = reservas;
    }
  }

  filtrarPorStatus(status: StatusReserva | null): void {
    this.filtroStatus = status;
    this.carregarReservas();
  }

  campoInvalido(nomeCampo: string): boolean {
    const campo = this.formReserva.get(nomeCampo);
    return !!campo && campo.invalid && (campo.touched || this.tentouSalvar);
  }

  saidaAntesDaEntrada(): boolean {
    const dataSaida = this.formReserva.controls.dataSaida;
    return this.formReserva.hasError('saidaAntesDaEntrada') && (dataSaida.touched || this.tentouSalvar);
  }

  salvarReserva(): void {
    this.tentouSalvar = true;

    if (this.formReserva.invalid) {
      this.toastr.error('Verifique os campos marcados.', 'Erro');
      return;
    }

    const valores = this.formReserva.getRawValue();
    const pet = this.listaPets.find((petSalvo) => petSalvo.id === valores.idPet);

    if (!pet) {
      this.toastr.error('Selecione um pet cadastrado.', 'Erro');
      return;
    }

    const dataEntrada = this.converterParaTexto(valores.dataEntrada!);
    const dataSaida = this.converterParaTexto(valores.dataSaida!);
    const dataCadastro = this.reservaEmEdicao ? this.reservaEmEdicao.dataCadastro : this.dataDeHoje();
    const quantidadeDiarias = this.calcularDiarias(dataEntrada, dataSaida);

    const mensagemErro = this.validarRegras(pet, dataEntrada, dataSaida, dataCadastro, quantidadeDiarias);
    if (mensagemErro) {
      this.toastr.error(mensagemErro, 'Erro');
      return;
    }

    const valorDiaria = this.calcularValorDiaria(pet);
    const incluiBanho = !!valores.incluiBanho;
    const reserva: Reserva = {
      id: this.reservaEmEdicao ? this.reservaEmEdicao.id : Date.now(),
      idPet: pet.id,
      nomePet: pet.nome,
      descricaoPet: descreverEspecie(pet),
      dataCadastro: dataCadastro,
      dataEntrada: dataEntrada,
      dataSaida: dataSaida,
      incluiBanho: incluiBanho,
      status: 'AGENDADA',
      quantidadeDiarias: quantidadeDiarias,
      valorDiaria: valorDiaria,
      valorTotal: this.calcularValorTotal(valorDiaria, quantidadeDiarias, incluiBanho),
      valorMulta: 0
    };

    const reservas = this.reservaService.listarReservas();
    const valorFormatado = this.formatarValor(reserva.valorTotal);

    if (this.reservaEmEdicao) {
      const indice = reservas.findIndex((reservaSalva) => reservaSalva.id === reserva.id);
      reservas[indice] = reserva;
      this.toastr.success(`Reserva atualizada. Valor: ${valorFormatado}.`, 'Sucesso');
    } else {
      reservas.push(reserva);
      this.toastr.success(`Reserva cadastrada. Valor: ${valorFormatado}.`, 'Sucesso');
    }

    this.reservaService.salvarReservas(reservas);
    this.carregarReservas();
    this.limparFormulario();
  }

  editarReserva(reserva: Reserva): void {
    if (reserva.status !== 'AGENDADA') {
      this.toastr.error('Só reservas agendadas podem ser editadas.', 'Erro');
      return;
    }

    this.reservaEmEdicao = reserva;
    this.formReserva.patchValue({
      idPet: reserva.idPet,
      dataEntrada: textoParaData(reserva.dataEntrada),
      dataSaida: textoParaData(reserva.dataSaida),
      incluiBanho: reserva.incluiBanho
    });
    this.tentouSalvar = false;
  }

  cancelarReserva(reserva: Reserva): void {
    if (reserva.status !== 'AGENDADA') {
      this.toastr.error('Só reservas agendadas podem ser canceladas.', 'Erro');
      return;
    }

    this.idReservaConfirmandoCancelamento = reserva.id;
  }

  desistirDoCancelamento(): void {
    this.idReservaConfirmandoCancelamento = null;
  }

  limparFormulario(): void {
    this.formReserva.reset({ idPet: null, dataEntrada: null, dataSaida: null, incluiBanho: false });
    this.reservaEmEdicao = null;
    this.tentouSalvar = false;
  }

  nomeDoPet(reserva: Reserva): string {
    const pet = this.listaPets.find((petSalvo) => petSalvo.id === reserva.idPet);
    return pet ? pet.nome : reserva.nomePet;
  }

  especieDoPet(reserva: Reserva): string {
    const pet = this.listaPets.find((petSalvo) => petSalvo.id === reserva.idPet);
    return pet ? descreverEspecie(pet) : reserva.descricaoPet;
  }

  descreverEstadia(reserva: Reserva): string {
    const diarias = reserva.quantidadeDiarias === 1 ? 'diária' : 'diárias';
    const banho = reserva.incluiBanho ? 'com banho' : 'sem banho';
    return `${reserva.quantidadeDiarias} ${diarias}, ${banho}`;
  }

  private validarRegras(pet: Pet, dataEntrada: string, dataSaida: string, dataCadastro: string,
    quantidadeDiarias: number): string | null {
    if (dataEntrada < dataCadastro) {
      return `A entrada não pode ser anterior à data de cadastro da reserva (${this.formatarData(dataCadastro)}).`;
    }

    if (quantidadeDiarias > this.maximoDiarias) {
      return `A estadia pode ter no máximo ${this.maximoDiarias} diárias (informado: ${quantidadeDiarias}).`;
    }

    if (pet.validadeVacina < dataSaida) {
      return `A vacina do pet ${pet.nome} vence em ${this.formatarData(pet.validadeVacina)}, `
        + `antes da saída em ${this.formatarData(dataSaida)}.`;
    }

    const reservaSobreposta = this.buscarReservaSobreposta(pet.id, dataEntrada, dataSaida);
    if (reservaSobreposta) {
      return `O pet ${pet.nome} já possui reserva agendada entre `
        + `${this.formatarData(reservaSobreposta.dataEntrada)} e ${this.formatarData(reservaSobreposta.dataSaida)}.`;
    }

    return null;
  }

  private buscarReservaSobreposta(idPet: number, dataEntrada: string, dataSaida: string): Reserva | undefined {
    const idReservaEmEdicao = this.reservaEmEdicao ? this.reservaEmEdicao.id : null;

    return this.reservaService.listarReservas().find((reserva) =>
      reserva.idPet === idPet
      && reserva.status === 'AGENDADA'
      && reserva.id !== idReservaEmEdicao
      && dataEntrada < reserva.dataSaida
      && dataSaida > reserva.dataEntrada
    );
  }

  private calcularDiarias(dataEntrada: string, dataSaida: string): number {
    const umDiaEmMilissegundos = 24 * 60 * 60 * 1000;
    const entrada = textoParaData(dataEntrada);
    const saida = textoParaData(dataSaida);

    return Math.round((saida.getTime() - entrada.getTime()) / umDiaEmMilissegundos);
  }

  private calcularValorDiaria(pet: Pet): number {
    if (pet.especie === 'GATO') {
      return this.valorDiariaGato;
    }
    if (pet.porte === 'P') {
      return this.valorDiariaCaoP;
    }
    if (pet.porte === 'M') {
      return this.valorDiariaCaoM;
    }
    return this.valorDiariaCaoG;
  }

  private calcularValorTotal(valorDiaria: number, quantidadeDiarias: number, incluiBanho: boolean): number {
    let valorDiarias = valorDiaria * quantidadeDiarias;

    if (quantidadeDiarias >= this.diariasParaDesconto) {
      valorDiarias = valorDiarias - valorDiarias * this.percentualDesconto;
    }

    const valorDoBanho = incluiBanho ? this.valorBanho : 0;

    return Math.round((valorDiarias + valorDoBanho) * 100) / 100;
  }

  private calcularMulta(reserva: Reserva): number {
    const umaHoraEmMilissegundos = 60 * 60 * 1000;
    const entrada = textoParaData(reserva.dataEntrada);
    entrada.setHours(this.horaEntrada);

    const horasAteEntrada = (entrada.getTime() - Date.now()) / umaHoraEmMilissegundos;

    return horasAteEntrada < this.horasMinimasSemMulta ? reserva.valorDiaria : 0;
  }

  confirmarCancelamento(reserva: Reserva): void {
    const valorMulta = this.calcularMulta(reserva);
    const reservas = this.reservaService.listarReservas();
    const reservaSalva = reservas.find((item) => item.id === reserva.id);

    if (!reservaSalva) {
      return;
    }

    reservaSalva.status = 'CANCELADA';
    reservaSalva.valorMulta = valorMulta;
    this.reservaService.salvarReservas(reservas);
    this.idReservaConfirmandoCancelamento = null;

    if (this.reservaEmEdicao?.id === reserva.id) {
      this.limparFormulario();
    }

    this.carregarReservas();
    this.toastr.success(`Reserva cancelada. Multa: ${this.formatarValor(valorMulta)}.`, 'Sucesso');
  }

  private dataDeHoje(): string {
    return this.datePipe.transform(new Date(), 'yyyy-MM-dd')!;
  }

  private converterParaTexto(data: Date): string {
    return this.datePipe.transform(data, 'yyyy-MM-dd')!;
  }

  private formatarData(data: string): string {
    return this.datePipe.transform(data, 'dd/MM/yyyy')!;
  }

  private formatarValor(valor: number): string {
    return this.currencyPipe.transform(valor)!;
  }
}
