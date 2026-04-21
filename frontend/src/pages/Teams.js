import React, { useState, useEffect } from 'react';
import {
  Box, Heading, VStack, HStack, Card, CardBody, CardHeader, Button, Text, Badge,
  SimpleGrid, Spinner, Alert, AlertIcon, Icon, Divider, useToast
} from '@chakra-ui/react';
import { FiUsers, FiAward, FiDownload, FiCheckCircle } from 'react-icons/fi';
import API_URL from '../config';

export default function Teams() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const response = await fetch(`${API_URL}/optimize/teams`);
      if (!response.ok) {
        throw new Error('Failed to fetch teams');
      }
      const data = await response.json();
      setTeams(data);
    } catch (error) {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to load saved teams.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const exportTeam = (team) => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Name,Role,Match Score,Matched Skills\n"
      + team.members.map(e => `${e.name},${e.role},${e.match_score},"${e.matched_skills.join(', ')}"`).join("\n");
      
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${team.team_name.replace(/\s+/g, '_')}_Roster.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Box>
      <VStack spacing={6} align="stretch">
        <Box>
          <Heading size="2xl" color="gray.800" mb={2}>
            Saved Teams
          </Heading>
          <Text color="gray.600" fontSize="lg">
            Review and export your finalized AI-optimized teams.
          </Text>
        </Box>

        {loading ? (
          <Card bg="whiteAlpha.800">
            <CardBody>
              <VStack py={8}>
                <Spinner size="xl" color="pueblo.500" />
                <Text mt={4} color="gray.600">Loading saved teams...</Text>
              </VStack>
            </CardBody>
          </Card>
        ) : teams.length === 0 ? (
          <Alert status="info" borderRadius="lg" bg="whiteAlpha.800" backdropFilter="blur(8px)">
            <AlertIcon />
            No optimized teams found. Go to the Optimize workspace to generate your first team.
          </Alert>
        ) : (
          <SimpleGrid columns={{ base: 1, xl: 2 }} spacing={6}>
            {teams.map((team) => (
              <Card key={team.id} shadow="xl" transition="all 0.3s" _hover={{ transform: 'translateY(-2px)', shadow: '2xl' }}>
                <CardHeader pb={0}>
                  <HStack justify="space-between" align="start">
                    <HStack>
                      <Box bg="pueblo.100" p={3} borderRadius="lg" color="pueblo.600">
                        <Icon as={FiAward} boxSize={6} />
                      </Box>
                      <VStack align="start" spacing={0}>
                        <Heading size="md" color="gray.800">{team.team_name}</Heading>
                        <Text fontSize="sm" color="gray.500">Created: {new Date(team.created_at).toLocaleDateString()}</Text>
                      </VStack>
                    </HStack>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      colorScheme="pueblo" 
                      leftIcon={<FiDownload />}
                      onClick={() => exportTeam(team)}
                    >
                      Export CSV
                    </Button>
                  </HStack>
                </CardHeader>
                <CardBody>
                  <Divider mb={4} />
                  <Heading size="sm" color="gray.700" mb={3}>Team Roster ({team.members?.length || 0} Members)</Heading>
                  <VStack align="stretch" spacing={3}>
                    {team.members?.map((member, idx) => (
                      <HStack key={idx} p={3} bg="gray.50" borderRadius="md" justify="space-between" border="1px solid" borderColor="gray.100">
                        <HStack spacing={3}>
                          <Box bg="white" border="1px solid" borderColor="gray.200" p={2} borderRadius="md" color="pueblo.500">
                            <Icon as={FiUsers} />
                          </Box>
                          <VStack align="start" spacing={0}>
                            <Text fontWeight="semibold">{member.name}</Text>
                            <HStack>
                              <Badge colorScheme="purple" variant="subtle">{member.role}</Badge>
                              {member.match_score >= 0.8 && (
                                <Badge colorScheme="green" variant="outline"><Icon as={FiCheckCircle} mr={1}/>Top Match</Badge>
                              )}
                            </HStack>
                          </VStack>
                        </HStack>
                        
                        <VStack align="end" spacing={1} display={{ base: 'none', md: 'flex' }}>
                          <Text fontSize="xs" color="gray.500">Matched Skills</Text>
                          <HStack flexWrap="wrap" justify="flex-end">
                            {(member.matched_skills || []).map((s, i) => (
                              <Badge key={i} colorScheme="blue" variant="subtle" fontSize="2xs">{s}</Badge>
                            ))}
                          </HStack>
                        </VStack>
                      </HStack>
                    ))}
                  </VStack>
                </CardBody>
              </Card>
            ))}
          </SimpleGrid>
        )}
      </VStack>
    </Box>
  );
}
