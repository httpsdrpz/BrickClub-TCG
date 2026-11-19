import { screen } from 'expo-router/testing-library';
import { renderOfficial } from '../helpers/official-router';
import * as configuration from '../../src/data/network/public-config';
test('offline routes render even if optional remote configuration is malformed',async()=>{const read=jest.spyOn(configuration,'readPublicConfig').mockImplementation(()=>{throw new Error('invalid private config');});try{await renderOfficial('/search');expect(screen.getByRole('header',{name:'Encontre sua próxima carta.'})).toBeTruthy();expect(read).not.toHaveBeenCalled();}finally{read.mockRestore();}});
