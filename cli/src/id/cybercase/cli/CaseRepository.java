package id.cybercase.cli;

import java.util.List;

// Mode lokal hanya memerlukan daftar dan penyimpanan satu investigasi per kasus.
interface CaseRepository {
  List<CaseService> list() throws Exception;
  void save(CaseService entry) throws Exception;
}
