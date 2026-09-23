import unittest

from repositorio_ambito import AmbitoDenegado, RepositorioObservaciones


class RepositorioConAmbitoTest(unittest.TestCase):
    def setUp(self):
        self.repositorio = RepositorioObservaciones(
            [{"id": "obs-184", "ambito": "las-tablas", "especie": "quetzal"}]
        )

    def test_entrega_un_documento_del_ambito_autorizado(self):
        documento = self.repositorio.buscar("obs-184", "las-tablas")
        self.assertEqual(documento["especie"], "quetzal")

    def test_no_revela_si_el_documento_existe_en_otro_ambito(self):
        with self.assertRaises(AmbitoDenegado):
            self.repositorio.buscar("obs-184", "corcovado")


if __name__ == "__main__":
    unittest.main()
